# Twelve independent calculations using only the standard R distribution.

scalar <- function(x) {
  stopifnot(length(x) == 1, is.finite(x))
  x
}

positive <- function(x) {
  stopifnot(scalar(x) > 0)
  x
}

count <- function(x, minimum = 0) {
  stopifnot(scalar(x) >= minimum, x == floor(x))
  x
}

probability <- function(x) {
  stopifnot(scalar(x) >= 0, x <= 1)
  x
}

shapes <- function(x) {
  stopifnot(length(x) == 2, all(x > 0), all(x == floor(x)))
  x
}

counts <- function(x) {
  stopifnot(length(x) == 2, all(x >= 0), all(x == floor(x)), x[1] <= x[2])
  x
}

updated <- function(prior, observed) {
  x <- counts(observed)
  shapes(prior) + c(x[1], x[2] - x[1])
}

log_predictive <- function(k, n, ab) {
  lchoose(n, k) + lbeta(ab[1] + k, ab[2] + n - k) - lbeta(ab[1], ab[2])
}

predictive <- function(k, n, ab) exp(log_predictive(k, n, ab))

# 1. Count successes and failures once for both priors.
five_results <- function(d) {
  stopifnot(!is.null(d$outcomes), all(d$outcomes %in% 0:1))
  sample <- c(sum(d$outcomes), length(d$outcomes))
  ab <- updated(d$prior, sample)
  cd <- updated(d$comparison, sample)
  c(successes = sample[1], trials = sample[2],
    posterior_a = ab[1], posterior_b = ab[2],
    next_success = ab[1] / sum(ab),
    rate_lower_90 = qbeta(0.05, ab[1], ab[2]),
    rate_upper_90 = qbeta(0.95, ab[1], ab[2]),
    rate_above_half = pbeta(0.5, ab[1], ab[2], lower.tail = FALSE),
    comparison_next = cd[1] / sum(cd))
}

# 2. Keep undefined conditional results out of the numeric table.
flagged_items <- function(d) {
  n <- count(d$population, 1)
  p <- probability(d$prevalence)
  se <- probability(d$sensitivity)
  fp <- probability(d$false_positive)
  flags <- c(true_flags = n * p * se, false_flags = n * (1 - p) * fp)
  out <- flags
  if (sum(flags) > 0) {
    out <- c(out, affected_given_flag = unname(flags[1]) / sum(flags))
  }
  if (fp > 0 && p < 1) {
    odds <- p / (1 - p)
    out <- c(out, prior_odds = odds, likelihood_ratio = se / fp,
             posterior_odds = odds * se / fp)
  }
  out
}

# 3. Predict from each prior before updating.
prior_surprise <- function(d) {
  x <- counts(d$sample)
  out <- numeric()
  for (name in c("low", "uniform", "high")) {
    ab <- shapes(d[[name]])
    post <- updated(ab, x)
    row <- c(prior_tail = sum(predictive(x[1]:x[2], x[2], ab)),
             mean = post[1] / sum(post),
             lower_90 = qbeta(0.05, post[1], post[2]),
             upper_90 = qbeta(0.95, post[1], post[2]))
    names(row) <- paste(name, names(row), sep = "_")
    out <- c(out, row)
  }
  out
}

# 4. Compare two count variances and minimize expected loss over capacities.
batch_capacity <- function(d) {
  x <- counts(d$sample)
  ab <- updated(d$prior, x)
  m <- count(d$batch, 1)
  short <- positive(d$shortage_cost)
  unused <- positive(d$unused_cost)
  k <- 0:m
  mass <- predictive(k, m, ab)
  # Compare losses before division by their common denominator to preserve ties.
  weights <- round(choose(ab[1] + k - 1, k)) * round(choose(ab[2] + m - k - 1, m - k))
  p <- ab[1] / sum(ab)
  losses <- vapply(k, function(capacity) {
    sum(weights * (short * pmax(k - capacity, 0) + unused * pmax(capacity - k, 0)))
  }, numeric(1))
  best <- which.min(losses)
  # Compare models on the original sample with equal prior odds.
  fixed <- dbinom(x[1], x[2], 0.5)
  flexible <- predictive(x[1], x[2], d$prior)
  c(mean_count = m * p,
    predictive_variance = m * p * (1 - p) * (sum(ab) + m) / (sum(ab) + 1),
    plugin_variance = m * p * (1 - p),
    majority_probability = sum(mass[k > m / 2]),
    rate_above_half = pbeta(0.5, ab[1], ab[2], lower.tail = FALSE),
    capacity = k[best], expected_loss = losses[best] / sum(weights),
    cdf_at_capacity = sum(mass[seq_len(best)]),
    fixed_mass = fixed, flexible_mass = flexible,
    fixed_over_flexible = fixed / flexible,
    fixed_model_probability = fixed / (fixed + flexible))
}

# 5. The posterior predictive count follows a negative binomial distribution.
signal_rate <- function(d) {
  y <- count(d$count)
  hours <- scalar(d$hours)
  stopifnot(hours >= 0, y == 0 || hours > 0)
  shape <- positive(d$shape) + y
  rate <- positive(d$rate_hours) + hours
  future <- positive(d$future_hours)
  p <- rate / (rate + future)
  c(posterior_shape = shape, posterior_rate_hours = rate,
    signals_per_hour = shape / rate,
    mean_count = shape * (1 - p) / p,
    count_variance = shape * (1 - p) / p^2,
    mean_count_minutes = (60 * future) * shape / (60 * rate))
}

# 6. Gaussian noise contributes to uncertainty about an individual response.
normal_slope <- function(d) {
  stopifnot(length(d$x) == length(d$y))
  xx <- positive(drop(crossprod(d$x)))
  xy <- drop(crossprod(d$x, d$y))
  noise <- positive(d$noise_sd)^2
  precision <- 1 / positive(d$prior_sd)^2
  variance <- 1 / (precision + xx / noise)
  at <- scalar(d$predict_x)
  slope <- log(positive(d$odds_ratio))
  c(sum_xx = xx, sum_xy = xy, prior_precision = precision,
    ols_slope = xy / xx, posterior_slope = variance * xy / noise,
    slope_variance = variance, mean_response_variance = at^2 * variance,
    new_response_variance = noise + at^2 * variance,
    binary_at_zero = plogis(0), binary_at_one = plogis(slope))
}

# 7. Refit the discrete population distribution after leaving out one whole site.
site_prediction <- function(d) {
  y <- d$successes
  n <- d$trials
  i <- count(d$site, 1)
  stopifnot(length(y) == length(n), i <= length(n), all(y >= 0 & y <= n),
            all(n > 0), all(y == floor(y)), all(n == floor(n)))
  fixed <- shapes(d$fixed_prior)
  grid <- expand.grid(k = c(4, 12, 40), q = c(0.25, 0.5, 0.75))
  a <- grid$k * grid$q
  b <- grid$k - a
  weights <- function(rows) {
    score <- vapply(seq_along(a), function(j) {
      sum(log_predictive(y[rows], n[rows], c(a[j], b[j])))
    }, numeric(1))
    mass <- exp(score - max(score))
    mass / sum(mass)
  }
  rows <- seq_along(y)
  full <- weights(rows)
  training <- weights(rows[-i])
  score <- sum(training * vapply(seq_along(a), function(j) {
    predictive(y[i], n[i], c(a[j], b[j]))
  }, numeric(1)))
  c(raw_fraction = y[i] / n[i],
    separate_mean = (y[i] + 1) / (n[i] + 2),
    pooled_mean = (sum(y) + 1) / (sum(n) + 2),
    fixed_mean = (fixed[1] + y[i]) / (sum(fixed) + n[i]),
    known_site_next = sum(full * (a + y[i]) / (a + b + n[i])),
    new_site_next = sum(full * grid$q),
    unseen_site_next = sum(training * grid$q),
    held_out_mass = score, held_out_log_score = log(score))
}

# 8. Enumerate strings as bit patterns. Use a common latent rate across a string.
switch_counts <- function(d) {
  prior <- shapes(d$prior)
  out <- numeric()
  for (name in c("clustered", "alternating")) {
    observed <- d[[name]]
    n <- length(observed)
    y <- sum(observed)
    stopifnot(n >= 1, n <= 16, all(observed %in% 0:1))
    ab <- updated(prior, c(y, n))
    switches <- sum(diff(observed) != 0)
    strings <- 0:(2^n - 1)
    previous <- bitwAnd(strings, 1L)
    k <- previous
    changes <- integer(length(strings))
    for (j in seq_len(n - 1)) {
      next_bit <- bitwAnd(bitwShiftR(strings, j), 1L)
      changes <- changes + (previous != next_bit)
      k <- k + next_bit
      previous <- next_bit
    }
    hit <- if (name == "clustered") changes <= switches else changes >= switches
    mass <- exp(lbeta(ab[1] + k, ab[2] + n - k) - lbeta(ab[1], ab[2]))
    row <- c(switches = switches, predictive_tail = sum(mass[hit]),
             conditional_tail = mean(hit[k == y]))
    names(row) <- paste(name, names(row), sep = "_")
    out <- c(out, row)
  }
  out
}

# 9. Use the same portable stream, proposal order and warmup in all languages.
chain_comparison <- function(d) {
  ab <- shapes(d$target)
  start <- d$starts
  warmup <- count(d$warmup)
  retained <- count(d$retained, 2)
  seed <- count(d$seed, 1)
  stopifnot(seed < 2147483647, length(start) >= 2, all(start > 0 & start < 1))
  uniform <- function() {
    seed <<- (16807 * seed) %% 2147483647
    seed / 2147483647
  }
  size <- retained * length(start)
  iid <- replicate(size, sort(replicate(sum(ab) - 1, uniform()))[ab[1]])
  out <- c(target_mean = ab[1] / sum(ab),
           independent_mean = mean(iid), independent_mcse = sd(iid) / sqrt(size))
  density <- function(x) dbeta(x, ab[1], ab[2], log = TRUE)
  for (name in c("regular", "narrow")) {
    scale <- positive(d[[paste0(name, "_sd")]])
    means <- numeric(length(start))
    accepted <- 0
    for (j in seq_along(start)) {
      p <- start[j]
      draws <- numeric(retained)
      for (step in seq_len(warmup + retained)) {
        z <- sqrt(-2 * log(uniform())) * cos(2 * pi * uniform())
        proposed <- p + scale * z
        log_u <- log(uniform())
        if (proposed > 0 && proposed < 1 && log_u < density(proposed) - density(p)) {
          p <- proposed
          if (step > warmup) accepted <- accepted + 1
        }
        if (step > warmup) draws[step - warmup] <- p
      }
      means[j] <- mean(draws)
    }
    names(means) <- paste0("chain_", seq_along(start))
    row <- c(means, mean = mean(means), spread = diff(range(means)),
             acceptance = accepted / size)
    names(row) <- paste(name, names(row), sep = "_")
    out <- c(out, row)
  }
  out
}

# 10. Fit the current count with each fixed discount, then update a prior mixture.
historical_weight <- function(d) {
  history <- counts(d$historical)
  current <- counts(d$current)
  delta <- (0:4) / 4
  out <- (1 + current[1] + delta * history[1]) / (2 + current[2] + delta * history[2])
  names(out) <- paste0("power_", 100 * delta, "_mean")
  for (name in c("current", "aligned")) {
    x <- counts(d[[name]])
    priors <- list(updated(c(1, 1), history), c(1, 1))
    mass <- vapply(priors, function(ab) predictive(x[1], x[2], ab), numeric(1))
    means <- vapply(priors, function(ab) (ab[1] + x[1]) / (sum(ab) + x[2]), numeric(1))
    row <- c(history_weight = mass[1] / sum(mass), mixture_mean = weighted.mean(means, mass))
    names(row) <- paste(name, names(row), sep = "_")
    out <- c(out, row)
  }
  out
}

# 11. Compute exact design probabilities without rounding the boundaries.
stopping_rule <- function(d) {
  null <- probability(d$null_rate)
  threshold <- probability(d$threshold)
  early <- count(d$early, 1)
  final <- count(d$final, early + 1)
  boundary <- function(n) {
    k <- 0:n
    crosses <- pbeta(null, 1 + k, 1 + n - k, lower.tail = FALSE) >= threshold
    min(c(k[crosses], n + 1))
  }
  first <- boundary(early)
  last <- boundary(final)
  out <- c(early_boundary = first, final_boundary = last)
  rates <- c(null = null, alternative = probability(d$alternative))
  for (name in names(rates)) {
    p <- rates[[name]]
    stop <- pbinom(first - 1, early, p, lower.tail = FALSE)
    i <- (0:early)[(0:early) < first]
    later <- sum(dbinom(i, early, p) * pbinom(last - i - 1, final - early, p,
                                               lower.tail = FALSE))
    row <- c(final_only = pbinom(last - 1, final, p, lower.tail = FALSE),
             two_looks = stop + later, expected_n = final - (final - early) * stop)
    names(row) <- paste(name, names(row), sep = "_")
    out <- c(out, row)
  }
  out
}

# 12. Integrate over both uncertain arm probabilities. Invert the difference CDF.
difference_tail <- function(experimental, control, margin) {
  if (margin < 0) return(1 - difference_tail(control, experimental, -margin))
  if (margin == 1) return(0)
  integrand <- function(t) {
    dbeta(t, experimental[1], experimental[2]) * pbeta(t - margin, control[1], control[2])
  }
  integrate(integrand, margin, 1, rel.tol = 1e-12, abs.tol = 1e-13)$value
}

arm_difference <- function(d) {
  margin <- scalar(d$margin)
  stopifnot(abs(margin) <= 1)
  for (arm in c("experimental", "control")) {
    broad <- counts(d[[paste0("resp_", arm)]])
    strict <- counts(d[[paste0("cr_", arm)]])
    stopifnot(broad[1] >= strict[1], broad[2] == strict[2])
  }
  out <- numeric()
  for (name in c("resp", "cr")) {
    e <- updated(d$prior, d[[paste0(name, "_experimental")]])
    c0 <- updated(d$prior, d[[paste0(name, "_control")]])
    quantile <- function(p) {
      uniroot(function(x) 1 - difference_tail(e, c0, x) - p, c(-1, 1), tol = 1e-13)$root
    }
    row <- c(mean_difference = e[1] / sum(e) - c0[1] / sum(c0),
             above_zero = difference_tail(e, c0, 0),
             above_margin = difference_tail(e, c0, margin),
             lower_90 = quantile(0.05), upper_90 = quantile(0.95))
    names(row) <- paste(name, names(row), sep = "_")
    out <- c(out, row)
  }
  out
}

main <- function() {
  calculations <- list(five_results, flagged_items, prior_surprise, batch_capacity,
                       signal_rate, normal_slope, site_prediction, switch_counts,
                       chain_comparison, historical_weight, stopping_rule, arm_difference)
  args <- commandArgs(trailingOnly = TRUE)
  ids <- as.character(seq_along(calculations))
  if (length(args) > 1 || !all(args %in% ids)) {
    stop("Supply one exercise ID from 1 to 12, or omit it to run all.")
  }
  script <- sub("^--file=", "", grep("^--file=", commandArgs(), value = TRUE))
  root <- dirname(normalizePath(gsub("~+~", " ", script, fixed = TRUE)))
  table <- read.csv(file.path(root, "inputs.csv"), colClasses = "character")
  stopifnot(identical(names(table), c("exercise", "parameter", "values")),
            !anyDuplicated(table[c("exercise", "parameter")]), all(nzchar(table$parameter)))
  fields <- lapply(strsplit(trimws(table$values), "[[:space:]]+"), as.numeric)
  stopifnot(all(is.finite(unlist(fields))))
  names(fields) <- table$parameter
  for (id in if (length(args)) args else ids) {
    row <- calculations[[as.integer(id)]](fields[table$exercise == id])
    stopifnot(all(is.finite(row)))
    cat(sprintf("%s\t%s\t%.10f\n", id, names(row), row), sep = "")
  }
}

if (sys.nframe() == 0L) main()
