# Independently calculate the diagnostics from saved states and the rank law
# from the generative model. Run from the atlas directory with Rscript --vanilla.
args <- commandArgs(trailingOnly = TRUE)
path <- if (length(args)) args[1] else "data/diagnostics.json"
d <- jsonlite::fromJSON(path, simplifyVector = FALSE)
values <- function(x) unlist(x, use.names = FALSE)

agree <- function(label, actual, expected, tol = 1e-10) {
  a <- values(actual)
  b <- values(expected)
  if (!length(a) || length(a) != length(b) || any(!is.finite(c(a,b)))) {
    stop(label, " has missing, nonfinite or mismatched inputs")
  }
  error <- max(abs(a - b))
  if (error > tol) stop(label, " differs by ", format(error, digits = 10))
}

area <- function(f, from = 0, to = 1) {
  integrate(f, from, to, abs.tol = 1e-12, rel.tol = 1e-11)$value
}

target <- d$target
kernel <- function(p) p^4 * (1-p)^3
normalizer <- area(kernel)
mu <- area(function(p) p * kernel(p)) / normalizer
sigma <- sqrt(area(function(p) (p - mu)^2 * kernel(p)) / normalizer)
agree("Target mean", target$mean, mu)
agree("Target SD", target$sd, sigma)
agree("Probability above one half", target$aboveHalf, area(kernel, .5) / normalizer)
agree("Interval", target$interval90, qbeta(c(.05,.95), 5, 4))
grid <- target$grid
p <- (seq_along(grid$p) - .5) / length(grid$p)
agree("Grid", grid$p, p)
agree("Grid density", grid$density, kernel(p) / normalizer)
agree("Grid mean", grid$mean, weighted.mean(p, kernel(p)))
agree("Grid probability", grid$aboveHalf, weighted.mean(p > .5, kernel(p)))

# Columns are split chains. This calculation uses base R's acf() and
# processes paired correlations sequentially, independently of NumPy's FFT.
scores <- function(x) {
  r <- rank(c(x), ties.method = "average")
  matrix(qnorm((r - 3/8) / (length(r) + 1/4)), nrow = nrow(x))
}
ratio <- function(x) {
  n <- nrow(x)
  W <- mean(apply(x, 2, var))
  B <- n * var(colMeans(x))
  sqrt(((n - 1) * W + B) / (n * W))
}
effective <- function(x) {
  n <- nrow(x)
  total <- length(x)
  W <- mean(apply(x, 2, var))
  V <- W * (1 - 1/n) + var(colMeans(x))
  lagcov <- apply(x, 2, function(s) {
    as.vector(acf(s, lag.max = n-1, type = "covariance", plot = FALSE)$acf)
  })
  rho <- function(k) if (k == 0) 1 else (V - W + mean(lagcov[k+1,])) / V
  limit <- Inf
  tau <- -1
  k <- 0
  repeat {
    even <- rho(k)
    pair <- even + rho(k+1)
    if (pair <= 0 || k >= n-5) {
      tau <- tau + if (pair < 0) max(0, even) else even
      break
    }
    limit <- min(pair, limit)
    tau <- tau + 2 * limit
    k <- k+2
  }
  total / max(1 / log10(total), tau)
}

for (key in names(d$runs)) {
  run <- d$runs[[key]]
  x <- vapply(run$chains, function(chain) values(chain$draws), numeric(run$retained))
  stopifnot(all(x > 0 & x < 1), nrow(x) %% 2 == 0)
  agree("Iteration labels", run$index, run$warmup + seq_len(nrow(x)), 0)
  agree("Pooled mean", run$mean, mean(x))
  agree("Pooled SD", run$sd, sd(c(x)))
  agree("Mass above half", run$aboveHalf, mean(x > .5))
  bins <- matrix(cut(rank(c(x)), values(d$rankEdges), labels = FALSE), nrow(x))
  for (j in seq_len(ncol(x))) {
    chain <- run$chains[[j]]
    agree("Chain mean", chain$mean, mean(x[,j]))
    agree("Rank histogram", chain$rankBins, tabulate(bins[,j], length(d$rankEdges)-1), 0)
    correls <- acf(x[,j], lag.max = max(values(d$lags)), plot = FALSE)$acf
    agree("Autocorrelations", chain$acf, correls[1 + values(d$lags)])
    if (run$warmup > 0) {
      before <- tail(values(chain$warmup), 1)
      agree("Acceptance", chain$acceptance, mean(diff(c(before, x[,j])) != 0))
    }
  }
  half <- nrow(x)/2
  split <- cbind(x[seq_len(half),], x[half + seq_len(half),])
  z <- scores(split)
  a <- ratio(z)
  b <- ratio(scores(abs(split - median(split))))
  bulk <- effective(z)
  lo <- effective(1 * (split <= quantile(x, .05)))
  hi <- effective(1 * (split >= quantile(x, .95)))
  raw <- effective(split)
  se <- sd(c(x)) / sqrt(raw)
  agree("Both R-hats and maximum", c(run$rhatRank, run$rhatFolded, run$rhat), c(a,b,max(a,b)))
  agree("Bulk, tail and mean ESS", c(run$essBulk, run$essTail, run$essMean),
        c(bulk, min(lo,hi), raw), 1e-7)
  agree("MCSE", run$mcse, se)
  flag <- max(a,b) >= 1.01 || min(bulk,lo,hi) < 100 * ncol(x)
  stopifnot(run$flagged == flag, flag == (key == "stuck"))
  if (!flag) {
    reference_se <- if (key == "independent") sigma / sqrt(length(x)) else se
    stopifnot(abs(mean(x) - mu) <= 5 * reference_se)
  }
  cat(sprintf("%s  R-hat %.8f  bulk %.5f  tail %.5f  mean ESS %.5f  MCSE %.8f\n",
              key, max(a,b), bulk, min(lo,hi), raw, se))
}

# Conditional on y and truth p, each posterior draw falls below p with
# probability F(p). Average this binomial rank law over p | y and then y.
s <- d$sbc
edges <- values(s$edges)
rank_law <- function(omit) {
  bins <- numeric(length(edges)-1)
  first <- second <- 0
  for (y in 0:s$trials) {
    A <- 2 + y
    B <- 2 + s$trials - y
    weight <- choose(s$trials, y) * beta(A,B) / beta(2,2)
    expectation <- function(h) {
      weight * area(function(p) dbeta(p,A,B) * h(pbeta(p,A,if (omit) 2 else B)))
    }
    for (j in seq_along(bins)) {
      bins[j] <- bins[j] + expectation(function(q) {
        pbinom(edges[j+1]-1, s$draws, q) - pbinom(edges[j]-1, s$draws, q)
      })
    }
    first <- first + expectation(function(q) s$draws * q)
    second <- second + expectation(function(q) s$draws*q*(1-q) + (s$draws*q)^2)
  }
  list(prob = bins, mean = first, variance = second - first^2)
}
for (key in c("correct", "omitted")) {
  ref <- rank_law(key == "omitted")
  agree("Rank law normalization", sum(ref$prob), 1)
  if (key == "correct") {
    agree("Discrete uniformity", ref$prob, diff(edges) / (s$draws+1))
    agree("Rank center", ref$mean, s$draws/2)
    agree("Expected count", s$expected, s$replicates * ref$prob[1])
    agree("Bin SD", s$binSD, sqrt(s$expected * (1-ref$prob[1])))
  }
  ranks <- values(s[[key]]$ranks)
  counts <- hist(ranks, breaks = edges, right = FALSE, plot = FALSE)$counts
  agree("Saved rank histogram", s[[key]]$counts, counts, 0)
  agree("Mean rank", s[[key]]$meanRank, mean(ranks))
  expected <- s$replicates * ref$prob
  z <- (counts - expected) / sqrt(expected * (1-ref$prob))
  stopifnot(max(abs(z)) < 5, abs(mean(ranks) - ref$mean) < 5 * sqrt(ref$variance / s$replicates))
  cat(sprintf("%s  mean rank %.5f  integrated %.5f  largest absolute bin z %.3f\n",
              key, mean(ranks), ref$mean, max(abs(z))))
}
