# Base R. Run Rscript --vanilla examples/atlas.R [E01 ... E10].
options(digits = 15)
file <- sub("^--file=", "", grep("^--file=", commandArgs(FALSE), value = TRUE)[1])
root <- dirname(dirname(normalizePath(file)))
wanted <- commandArgs(trailingOnly = TRUE)
stopifnot(all(wanted %in% sprintf("E%02d", seq_len(10))))
read_table <- function(name) {
    tab <- read.csv(file.path(root, "data", paste0(name, ".csv")), check.names = FALSE)
    stopifnot(!anyNA(tab), !anyDuplicated(names(tab)))
    tab
}
join_keys <- function(keys, tab, field) {
    ids <- tab[[field]]
    stopifnot(!anyDuplicated(ids), !anyDuplicated(keys), setequal(keys, ids))
    tab[match(keys, ids), , drop = FALSE]
}
report <- function(id, ...) {
    if (length(wanted) && !(id %in% wanted)) return(invisible(NULL))
    results <- list(...)
    for (key in names(results)) {
        v <- results[[key]]
        stopifnot(length(v) == 1L, is.finite(v))
        cat(sprintf("%s.%s\t%.12g\n", id, key, v))
    }
}
length2 <- function(x) sqrt(sum(x^2))
numeric_rank <- function(x) {
    s <- svd(x, nu = 0, nv = 0)$d
    sum(s > max(dim(x)) * .Machine$double.eps * s[1])
}
vec <- read_table("vectors")
v <- function(key) as.numeric(unlist(vec[match(key, vec$key), c("a", "b", "c")]))
# E01. Join before scoring.
toy <- read_table("teaching")
x <- as.matrix(toy[, c("A", "B", "C")])
meta <- join_keys(toy$id, read_table("labels"), "id")
score <- drop(x %*% v("weight"))
report("E01", first = score[1], last = tail(score, 1), condition_sum = sum(score * meta$condition))

# E02. Units and neighbors.
distance <- function(key, factor = 1) length2((v(key) - v("Q")) * c(factor, 1, 1))
report("E02", U = distance("U"), V = distance("V"), scaled_U = distance("U", 3), scaled_V = distance("V", 3))

# E03. Coordinates in a basis.
basis <- cbind(c(2, 1), c(0, 1))
coordinates <- solve(basis, c(4, 3))
report("E03", first = coordinates[1], second = coordinates[2], area = det(basis),
       collapsed_rank = numeric_rank(cbind(c(2, 1), c(4, 2))))

# E04. LAPACK QR with an explicit rank decision and pivot order.
fit_data <- read_table("fit")
qr_fit <- function(delta) {
    a <- with(fit_data, cbind(x, x + delta * z))
    stopifnot(numeric_rank(a) == ncol(a))
    f <- qr(a, LAPACK = TRUE)
    rhs <- crossprod(qr.Q(f), fit_data$y)
    slopes <- drop(backsolve(qr.R(f), rhs))[order(f$pivot)]
    predicted <- drop(a %*% slopes)
    e <- fit_data$y - predicted
    list(slopes = slopes, pred = predicted, residual = length2(e), orth = length2(crossprod(a, e)))
}
a <- qr_fit(1e-3)
b <- qr_fit(1e-7)
report("E04", slope1 = a$slopes[2], slope2 = b$slopes[2], residual = a$residual,
       orthogonal = a$orth, drift = length2(a$pred - b$pred), residual2 = b$residual)

# E05. Use sign-invariant quantities to compare two decompositions.
xc <- sweep(x, 2, colMeans(x))
e <- eigen(cov(x), symmetric = TRUE)
s <- svd(xc)
gap <- length2(tcrossprod(e$vectors[, 1]) - tcrossprod(s$v[, 1]))
report("E05", eigen = e$values[1], sigma = s$d[1], share = s$d[1]^2 / sum(s$d^2),
       projector_gap = gap, score_abs = abs(sum(xc[1, ] * s$v[, 1])))

# E06. One reproducible range-finding probe.
probe <- function(n, seed = 17) {
    omega <- numeric(n)
    for (i in seq_len(n)) {
        seed <- (48271 * seed) %% 2147483647
        omega[i] <- 2 * seed / 2147483647 - 1
    }
    omega
}
y <- xc %*% probe(ncol(xc))
q <- y / length2(y)
approx <- q %*% crossprod(q, xc)
best <- function(k) s$u[, seq_len(k), drop = FALSE] %*%
    diag(s$d[seq_len(k)], nrow = k) %*% t(s$v[, seq_len(k), drop = FALSE])
report("E06", rank2_sse = sum((xc - best(2))^2), rank1_sse = sum((xc - best(1))^2),
       sketch_sse = sum((xc - approx)^2))

# E07. Central differences of a two-layer network, then one attention row.
input <- c(1, -2)
w <- rbind(c(0.1, 0.2), c(-0.2, 0.1))
output_w <- c(1, -0.5)
hidden <- drop(tanh(input %*% w))
prediction <- sum(hidden * output_w)
gradient <- outer(input, (prediction - 0.3) * output_w * (1 - hidden^2))
loss <- function(weights) 0.5 * (drop(tanh(input %*% weights) %*% output_w) - 0.3)^2
estimate <- matrix(0, 2, 2)
for (i in seq_along(w)) {
    delta <- matrix(0, 2, 2)
    delta[i] <- 1e-5
    estimate[i] <- (loss(w + delta) - loss(w - delta)) / 2e-5
}
tokens <- rbind(v("token1"), v("token2"), v("token3"))
logits <- drop(tokens[, 1:2] %*% c(1, 0)) / sqrt(2)
prob <- exp(logits - max(logits))
prob <- prob / sum(prob)
report("E07", output = prediction, gradient11 = gradient[1, 1], max_error = max(abs(estimate - gradient)),
       probability = prob[1], attended = sum(prob * tokens[, 3]))

# E08. Align run IDs, fit a paired shift, project both withheld runs.
counts <- read_table("airway_counts")
stopifnot(!anyDuplicated(counts$gene))
raw <- t(as.matrix(counts[, -1]))
sample_info <- join_keys(rownames(raw), read_table("airway_samples"), "run")
stopifnot(!anyDuplicated(sample_info$gsm), all(sample_info$albut == "untrt"),
          all(raw >= 0), all(raw == floor(raw)), all(sample_info$assigned > 0),
          all(rowSums(raw) <= sample_info$assigned))
expr <- log2(1 + 1e6 * sweep(raw, 1, sample_info$assigned, "/"))
cell <- factor(sample_info$cell, levels = unique(sample_info$cell))
dex <- factor(sample_info$dex, levels = c("untrt", "trt"))
stopifnot(!anyNA(dex), all(table(cell, dex) == 1))
design <- model.matrix(~ cell + dex)
shift <- qr.solve(design, expr)["dextrt", ]
diffs <- vapply(levels(cell), function(line) {
    expr[cell == line & dex == "trt", ] - expr[cell == line & dex == "untrt", ]
}, numeric(ncol(expr)))
train <- sample_info$split == "train"
stopifnot(all(train == (cell != "N061011")))
projection <- prcomp(expr[train, ], center = TRUE, scale. = FALSE)
held <- predict(projection, expr[!train, ])[, 1:2, drop = FALSE]
share_first <- function(model) model$sdev[1]^2 / sum(model$sdev^2)
report("E08", rank = numeric_rank(design), contrast = shift[1],
       paired_gap = max(abs(rowMeans(diffs) - shift)), held_radius = length2(held[nrow(held), ]),
       axis_share = share_first(projection))


# E09. Row slices of CSR, undirected union graph and an isolate-safe walk.
tiny <- rbind(v("sparse1"), v("sparse2"), v("sparse3"))
probe_v <- v("probe")
nz <- which(t(tiny) != 0, arr.ind = TRUE)
columns <- nz[, 1]
stored <- tiny[cbind(nz[, 2], columns)]
pointers <- c(0L, cumsum(tabulate(nz[, 2], nrow(tiny))))
product <- vapply(seq_len(nrow(tiny)), function(i) {
    slice <- pointers[i] + seq_len(pointers[i + 1] - pointers[i])
    sum(stored[slice] * probe_v[columns[slice]])
}, numeric(1))
implicit <- product - sum(colMeans(tiny) * probe_v)
dense <- drop(sweep(tiny, 2, colMeans(tiny)) %*% probe_v)
cells <- read_table("cells")
active <- which(cells$isolated == 0)
adj <- matrix(0, nrow(cells), nrow(cells), dimnames = list(cells$id, cells$id))
for (i in active) {
    other <- setdiff(active, i)
    distance <- abs(cells$position[other] - cells$position[i])
    adj[i, other[order(distance, cells$id[other])][1:2]] <- 1
}
adj["C", "D"] <- 1
adj <- pmax(adj, t(adj))
degree <- rowSums(adj)
lap <- diag(degree) - adj
walk <- adj + diag(as.numeric(degree == 0))
walk <- sweep(walk, 1, rowSums(walk), "/")
start <- ifelse(cells$id == "C", 0.75, ifelse(cells$id == "I", 0.25, 0))
moved <- drop(start %*% walk)
report("E09", first = implicit[1], error = length2(implicit - dense),
       lap_gap = max(abs(rowSums(lap))), mass = sum(moved), isolate = moved["I"],
       bridge = moved["D"], csr_bytes = 100000 * 20000 * 0.01 * 12 + (100000 + 1) * 4)

# E10. Tune only among training rows. Always use the supplied fold memberships.
wine <- read_table("wine")
inputs <- as.matrix(wine[, !names(wine) %in% c("id", "class", "fold")])
train_ids <- which(wine$fold != "test")
test_ids <- which(wine$fold == "test")
stopifnot(!anyDuplicated(wine$id), !length(intersect(train_ids, test_ids)))
balanced <- function(truth, pred) {
    counts <- table(factor(truth, levels = 1:3), factor(pred, levels = 1:3))
    mean(diag(counts) / rowSums(counts))
}
classify <- function(fit_ids, held_ids, ranks) {
    stopifnot(!length(intersect(fit_ids, held_ids)), !length(intersect(fit_ids, test_ids)))
    x <- inputs[fit_ids, ]
    scale_fit <- prcomp(x, center = TRUE, scale. = TRUE)
    z <- scale(x, scale_fit$center, scale_fit$scale)
    unseen <- scale(inputs[held_ids, , drop = FALSE], scale_fit$center, scale_fit$scale)
    label <- wine$class[fit_ids]
    centers <- t(vapply(1:3, function(j) colMeans(z[label == j, , drop = FALSE]), numeric(ncol(x))))
    vapply(ranks, function(k) {
        if (k == 0) return(rep(which.max(tabulate(label)), nrow(unseen)))
        axes <- if (k == ncol(x)) diag(ncol(x)) else scale_fit$rotation[, seq_len(k), drop = FALSE]
        projected <- unseen %*% axes
        means <- centers %*% axes
        apply(projected, 1, function(row) which.min(rowSums(sweep(means, 2, row)^2)))
    }, integer(nrow(unseen)))
}
ranks <- seq_len(ncol(inputs) - 1L)
train_folds <- wine$fold[train_ids]
pred <- matrix(NA_integer_, length(train_ids), length(ranks))
for (f in unique(train_folds)) {
    held_fold <- train_folds == f
    pred[held_fold, ] <- classify(train_ids[!held_fold], train_ids[held_fold], ranks)
}
validation <- apply(pred, 2, function(cl) balanced(wine$class[train_ids], cl))
chosen <- ranks[which.max(validation)]
final <- classify(train_ids, test_ids, c(0, chosen, ncol(inputs)))
ba <- apply(final, 2, function(cl) balanced(wine$class[test_ids], cl))
report("E10", selected = chosen, validation = validation[chosen], majority = ba[1], pca = ba[2],
       full = ba[3], dex = shift[1], all_pc1 = share_first(prcomp(expr)), train_pc1 = share_first(projection))
