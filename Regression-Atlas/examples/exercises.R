# Run all ten exercises or supply one number. Exercise 8 uses survival.
script <- sub("^--file=", "", grep("^--file=", commandArgs(), value = TRUE))
# Rscript can encode spaces in the --file argument as ~+~.
root <- dirname(normalizePath(gsub("~+~", " ", script, fixed = TRUE)))
options(digits = 17, warn = 2)

read_input <- function(name) {
    d <- read.csv(file.path(root, "inputs", paste0(name, ".csv")), stringsAsFactors = FALSE)
    for (v in d) {
        if (anyNA(v) || (is.numeric(v) && any(!is.finite(v))) || (is.character(v) && any(v == ""))) {
            stop(name, " contains missing or nonfinite values")
        }
    }
    d
}

ridge <- function(X, y, test, penalty) {
    # Standardize from the training partition using divisor n.
    center <- colMeans(X)
    centered <- sweep(X, 2, center)
    scale <- sqrt(colMeans(centered^2))
    if (any(scale == 0)) stop("A predictor has zero training variance")
    Z <- sweep(centered, 2, scale, "/")
    augmented <- rbind(Z, sqrt(length(y) * penalty) * diag(ncol(Z)))
    slopes <- qr.solve(augmented, c(y - mean(y), rep(0, ncol(Z))))
    mean(y) + drop(sweep(sweep(test, 2, center), 2, scale, "/") %*% slopes)
}

exercise1 <- function(detail) {
    d <- read_input("bike")
    dates <- as.Date(d$date)
    if (any(diff(dates) != 1)) stop("Expected consecutive, unique forecast dates")
    if (any(d$split != ifelse(dates < as.Date("2012-07-01"), "development", "final"))) {
        stop("Wrong forecast split")
    }
    if (any(tail(d$seasonal, -7) != head(d$actual, -7))) stop("Invalid seasonal lag")
    out <- numeric()
    for (split in c("development", "final")) {
        rows <- d[d$split == split, ]
        y <- rows$actual
        if (!length(y) || diff(range(y)) == 0) stop("R-squared needs nonconstant totals")
        errors <- list()
        for (model in c("seasonal", "ols", "ridge", "boost")) {
            e <- rows[[model]] - y
            errors[[model]] <- abs(e)
            key <- paste(split, model, sep = ".")
            out[paste0(key, ".mae")] <- mean(abs(e))
            out[paste0(key, ".rmse")] <- sqrt(mean(e^2))
            out[paste0(key, ".bias")] <- mean(e)
            out[paste0(key, ".r2")] <- 1 - sum(e^2) / sum((y - mean(y))^2)
            for (i in seq_along(y)) detail[[paste(rows$date[i], model, "error", sep = ".")]] <- e[i]
        }
        out[paste0(split, ".ridge_minus_seasonal_mae")] <- mean(errors$ridge - errors$seasonal)
    }
    out
}

exercise2 <- function(detail) {
    d <- read_input("line")
    out <- numeric()
    for (prefix in c("base", "moved")) {
        if (prefix == "moved") d$y[nrow(d)] <- d$y[nrow(d)] + 2
        fit <- lm(y ~ x, d)
        if (fit$rank != 2) stop("Rank-deficient design")
        out[paste0(prefix, ".intercept")] <- coef(fit)[1]
        out[paste0(prefix, ".slope")] <- coef(fit)[2]
        out[paste0(prefix, ".rss")] <- sum(resid(fit)^2)
        for (i in seq_len(nrow(d))) {
            out[paste(prefix, "residual", i, sep = ".")] <- resid(fit)[i]
            out[paste(prefix, "leverage", i, sep = ".")] <- hatvalues(fit)[i]
        }
        for (kind in c("mean", "individual")) {
            interval <- if (kind == "mean") "confidence" else "prediction"
            limits <- predict(fit, newdata = d[2, , drop = FALSE], interval = interval, level = 0.95)
            out[paste0(prefix, ".", kind, "_width")] <- limits[1, "upr"] - limits[1, "lwr"]
        }
    }
    out
}

exercise3 <- function(detail) {
    d <- read_input("categories")
    train <- d$split == "train"
    counts <- table(d$level[train])
    kept <- names(counts)[counts >= 3]
    if (!setequal(kept, c("A", "B"))) stop("The worked contrast needs common levels A and B")
    d$label <- factor(ifelse(d$level %in% kept, d$level, "other"))
    predictions <- list()
    out <- numeric()
    for (reference in c("A", "B")) {
        d$label <- relevel(d$label, reference)
        fit <- lm(y ~ x * label, data = d[train, ])
        if (fit$rank != ncol(model.matrix(fit))) stop("Rank-deficient design")
        predictions[[reference]] <- predict(fit, newdata = d)
        for (value in c(1, 4)) {
            pair <- data.frame(x = value, label = c("A", "B"))
            out[paste0("reference_", reference, ".B_minus_A.at_", value)] <- diff(predict(fit, pair))
        }
    }
    out["largest_change"] <- max(abs(predictions$A - predictions$B))
    out[paste0("test.", d$level[!train])] <- predictions$A[!train]
    out
}

exercise4 <- function(detail) {
    odds <- read_input("odds")
    events <- odds$events
    trials <- odds$trials
    if (any(trials <= 0 | events < 0 | events > trials |
            trials %% 1 != 0 | events %% 1 != 0)) stop("Invalid events or trials")
    if (!setequal(odds$high, 0:1) || !setequal(odds$x, 0:1) || any(table(odds$high, odds$x) != 1)) {
        stop("Expected one odds row per binary high and x combination")
    }
    # In this 2 x 2 main-effects model, fitted counts preserve both margins.
    # A shift onto the diagonal and off the other cells must put all counts strictly inside (0, trials).
    diag <- odds$high == odds$x
    lower <- max(-events[diag], events[!diag] - trials[!diag])
    upper <- min(trials[diag] - events[diag], events[!diag])
    if (lower >= upper) stop("Complete or quasi-complete separation prevents a finite logit fit")
    fit <- glm(cbind(events, trials - events) ~ high + x, data = odds, family = binomial(link = "logit"))
    if (!fit$converged || fit$boundary) stop("Logit fit failed")
    out <- numeric()
    out["odds_ratio"] <- exp(coef(fit)["x"])
    for (i in seq_len(nrow(odds))) {
        key <- paste0("high_", odds$high[i], ".x_", odds$x[i])
        out[paste0(key, ".odds")] <- exp(predict(fit)[i])
        out[paste0(key, ".p")] <- fitted(fit)[i]
    }
    rates <- read_input("exposure")
    if (any(rates$weeks <= 0 | rates$count < 0 | rates$count %% 1 != 0)) {
        stop("Exposure must be positive and counts must be nonnegative integers")
    }
    if (!setequal(rates$x, 0:1)) stop("Expected both binary exposure groups")
    if (any(tapply(rates$count, rates$x, sum) == 0)) {
        stop("An exposure group with zero total events has no finite log rate")
    }
    fit <- glm(count ~ x + offset(log(weeks)), data = rates, family = poisson(link = "log"))
    if (!fit$converged || fit$boundary) stop("Rate fit failed")
    out["rate_ratio"] <- exp(coef(fit)["x"])
    for (x in 0:1) {
        values <- predict(fit, newdata = data.frame(x = x, weeks = c(1, 10, 20)), type = "response")
        out[paste0("x_", x, c(".rate", ".count_10", ".count_20"))] <- values
    }
    out
}

exercise5 <- function(detail) {
    d <- read_input("bias")
    out <- numeric()
    for (name in c("fixed", "moderate", "unstable")) {
        predictions <- d[[name]]
        out[paste0(name, ".bias2")] <- (mean(predictions) - 10)^2
        out[paste0(name, ".variance")] <- mean((predictions - mean(predictions))^2)
        out[paste0(name, ".noise")] <- 4
        out[paste0(name, ".mse")] <- mean(outer(predictions, c(8, 12), "-")^2)
    }

    curve <- read_input("curve")
    draws <- split(curve, curve$draw)
    x <- draws[[1]]$x
    truth <- draws[[1]]$truth
    for (d in draws) {
        if (!identical(x, d$x) || !identical(truth, d$truth)) stop("Draws must share a fixed grid and truth")
    }
    independent <- sapply(draws, function(d) d$test_y)
    models <- list(linear = c(1, 0), quadratic = c(2, 0), degree8 = c(8, 0),
                   ridge_005 = c(8, 0.05), ridge_1 = c(8, 1))
    for (name in names(models)) {
        params <- models[[name]]
        X <- outer(x, seq_len(params[1]), "^")
        # Each column holds predictions over the fixed grid from one training draw.
        predictions <- sapply(draws, function(d) ridge(X, d$train_y, X, params[2]))
        bias2 <- mean((rowMeans(predictions) - truth)^2)
        variance <- mean((predictions - rowMeans(predictions))^2)
        observed <- colMeans((predictions - independent)^2)
        gap <- observed - colMeans((predictions - truth)^2) - 1
        out[paste0(name, ".bias2")] <- bias2
        out[paste0(name, ".variance")] <- variance
        out[paste0(name, ".expected")] <- bias2 + variance + 1
        out[paste0(name, ".test_mse")] <- mean(observed)
        out[paste0(name, ".gap_se")] <- sd(gap) / sqrt(length(draws))
        center <- predictions[which.min(abs(x)), ]
        out[paste0(name, ".first_center")] <- center[1]
        for (i in seq_along(draws)) detail[[paste0(name, ".draw_", i, ".center")]] <- center[i]
    }
    out
}

exercise6 <- function(detail) {
    d <- read_input("components")
    train <- d$split == "train"
    X <- as.matrix(d[c("x1", "x2")])
    pca <- prcomp(X[train, ], center = TRUE, scale. = FALSE)
    out <- numeric()
    out["pc1.fraction"] <- pca$sdev[1]^2 / sum(pca$sdev^2)
    out["pc1.projector_12"] <- pca$rotation[1, 1] * pca$rotation[2, 1]
    for (k in 1:2) {
        scores <- predict(pca, newdata = X)[, seq_len(k), drop = FALSE]
        design <- cbind(1, scores)
        beta <- qr.solve(design[train, ], d$y[train])
        prediction <- drop(design[!train, ] %*% beta)
        out[paste0("pcr", k, ".rmse")] <- sqrt(mean((prediction - d$y[!train])^2))
        for (i in seq_along(prediction)) detail[[paste0("pcr", k, ".row_", d$id[!train][i])]] <- prediction[i]
    }

    genes <- read_input("genes")
    X <- as.matrix(genes[startsWith(names(genes), "g")])
    y <- genes$y
    screen <- function(rows) {
        cors <- cor(X[rows, ], y[rows])
        order(-abs(cors), seq_along(cors))[1:3]
    }
    leaked <- screen(rep(TRUE, length(y)))
    selected <- list()
    predictions <- list(baseline = numeric(length(y)), honest = numeric(length(y)), leaked = numeric(length(y)))
    for (fold in sort(unique(genes$fold))) {
        test <- genes$fold == fold
        predictions$baseline[test] <- mean(y[!test])
        chosen <- screen(!test)
        selected[[length(selected) + 1]] <- chosen
        for (key in c("honest", "leaked")) {
            columns <- if (key == "honest") chosen else leaked
            design <- cbind(1, X[, columns])
            predictions[[key]][test] <- design[test, ] %*% qr.solve(design[!test, ], y[!test])
            for (rank in seq_along(columns)) detail[[paste0(key, ".fold_", fold, ".rank_", rank)]] <- columns[rank]
        }
    }
    for (key in names(predictions)) out[paste0(key, ".rmse")] <- sqrt(mean((predictions[[key]] - y)^2))
    out["honest.mean_jaccard"] <- mean(combn(selected, 2, function(pair) {
        length(intersect(pair[[1]], pair[[2]])) / length(union(pair[[1]], pair[[2]]))
    }))
    out
}

exercise7 <- function(detail) {
    d <- read_input("visits")
    out <- c(icc = 1 / (1 + 4))
    for (split in c("later", "new")) {
        errors <- list(pooled = list(), partial = list())
        if (split == "later") errors$separate <- list()
        for (person in sort(unique(d$person[d$split == split]))) {
            past <- d[d$person == person & d$split == "past", ]
            future <- d[d$person == person & d$split == split, ]
            n <- nrow(past)
            if ((n > 0) != (split == "later") || (n > 0 && max(past$visit) >= min(future$visit))) {
                stop("History must precede later visits and exclude new people")
            }
            weight <- n / (n + 4)
            partial <- if (n > 0) 10 + weight * (mean(past$y) - 10) else 10
            out[paste0(person, ".weight")] <- weight
            out[paste0(person, ".prediction")] <- partial
            errors$pooled[[person]] <- abs(future$y - 10)
            errors$partial[[person]] <- abs(future$y - partial)
            if (n > 0) errors$separate[[person]] <- abs(future$y - mean(past$y))
            for (i in seq_len(nrow(future))) {
                detail[[paste0(person, ".visit_", future$visit[i], ".absolute_error")]] <- errors$partial[[person]][i]
            }
        }
        for (key in names(errors)) {
            out[paste(split, key, "row_mae", sep = ".")] <- mean(unlist(errors[[key]]))
            out[paste(split, key, "person_mae", sep = ".")] <- mean(sapply(errors[[key]], mean))
        }
    }
    out
}

exercise8 <- function(detail) {
    d <- read_input("events")
    if (anyDuplicated(d$id) || any(d$entry >= d$time) || !all(d$event %in% 0:1) || !all(d$x %in% 0:1)) {
        stop("Invalid event table")
    }
    times <- sort(unique(d$time[d$event == 1]))
    if (!length(times) || min(times) > 8 || max(d$time) < 8) stop("Day 8 needs event data and follow-up support")
    fit <- survival::coxph(survival::Surv(entry, time, event == 1) ~ x, data = d, ties = "efron")
    beta <- unname(coef(fit))
    se <- sqrt(vcov(fit)[1, 1])
    km <- survival::survfit(survival::Surv(entry, time, event == 1) ~ 1, data = d)
    for (time in times) {
        i <- match(time, km$time)
        detail[[paste0("day_", time, ".at_risk")]] <- km$n.risk[i]
        detail[[paste0("day_", time, ".events")]] <- km$n.event[i]
        detail[[paste0("day_", time, ".km")]] <- km$surv[i]
    }
    first <- function(b) {
        t <- min(times)
        weights <- exp(b * d$x)
        risk <- d$entry < t & t <= d$time
        failed <- d$time == t & d$event == 1
        deaths <- sum(failed)
        denominators <- sum(weights[risk]) - (seq_len(deaths) - 1) / deaths * sum(weights[failed])
        prod(weights[failed]) / prod(denominators)
    }
    base <- survival::basehaz(fit, centered = FALSE)
    hazard8 <- tail(base$hazard[base$time <= 8], 1)
    limit <- qnorm(0.975) * se
    c(null_first = first(0), null_loglik = fit$loglik[1], first = first(beta), loglik = fit$loglik[2],
      beta = beta, se = se, hr = exp(beta), hr_low = exp(beta - limit), hr_high = exp(beta + limit),
      hazard8 = hazard8, s0_day8 = exp(-hazard8), s1_day8 = exp(-hazard8 * exp(beta)),
      example_081 = 0.81^0.5, example_036 = 0.36^0.5)
}

exercise9 <- function(detail) {
    d <- read_input("folds")
    X <- as.matrix(d[c("x1", "x2", "x3")])
    people <- d$person
    folds <- d$fold
    y <- d$y
    if (anyDuplicated(d[c("person", "visit")])) stop("Duplicate person and visit")
    overlap <- function(ids) {
        sum(sapply(unique(ids), function(f) sum(people[ids == f] %in% people[ids != f])))
    }
    group_overlap <- overlap(folds)
    if (group_overlap > 0) stop("Person crosses grouped folds")
    last <- d$visit == max(d$visit)
    out <- c(row_split.overlap_rows = overlap(d$row_fold), group_split.overlap_rows = group_overlap,
             temporal.last_training_wave = max(d$visit[!last]), temporal.test_wave = min(d$visit[last]))
    prediction <- baseline <- numeric(length(y))
    penalties <- c("10" = 10, "1" = 1, "0.1" = 0.1, "0.001" = 0.001)
    for (outer in sort(unique(folds))) {
        test <- folds == outer
        inner_mae <- numeric()
        for (tag in names(penalties)) {
            errors <- numeric()
            for (inner in sort(unique(folds[!test]))) {
                valid <- folds == inner
                train <- !test & !valid
                fitted <- ridge(X[train, ], y[train], X[valid, ], penalties[[tag]])
                errors <- c(errors, abs(fitted - y[valid]))
            }
            inner_mae[tag] <- mean(errors)
            detail[[paste0("fold_", outer, ".lambda_", tag, ".inner_mae")]] <- inner_mae[tag]
        }
        chosen <- penalties[which.min(inner_mae)]
        out[paste0("fold_", outer, ".lambda")] <- chosen
        out[paste0("fold_", outer, ".inner_mae")] <- min(inner_mae)
        prediction[test] <- ridge(X[!test, ], y[!test], X[test, ], chosen)
        baseline[test] <- mean(y[!test])
        out[paste0("fold_", outer, ".outer_mae")] <- mean(abs(prediction[test] - y[test]))
    }
    for (i in seq_along(y)) {
        key <- paste0(people[i], ".visit_", d$visit[i])
        detail[[paste0(key, ".ridge")]] <- prediction[i]
        detail[[paste0(key, ".ridge_error")]] <- prediction[i] - y[i]
        detail[[paste0(key, ".baseline_error")]] <- baseline[i] - y[i]
    }
    errors <- abs(prediction - y)
    ref_errors <- abs(baseline - y)
    out["ridge.mae"] <- mean(errors)
    out["baseline.mae"] <- mean(ref_errors)
    out["paired_change"] <- mean(errors - ref_errors)
    out
}

exercise10 <- function(detail) {
    d <- read_input("probability")
    p <- d$p
    y <- d$y
    if (any(p <= 0 | p >= 1) || !setequal(y, 0:1)) {
        stop("Log-odds and AUC require interior probabilities and both binary classes")
    }
    out <- c(prevalence = mean(y))
    scores <- list(original = p, sharpened = plogis(2 * qlogis(p)))
    for (name in names(scores)) {
        score <- scores[[name]]
        npos <- sum(y == 1)
        # Average ranks give half credit for tied positive-negative pairs.
        out[paste0(name, ".auc")] <- (sum(rank(score)[y == 1]) - npos * (npos + 1) / 2) / (npos * sum(y == 0))
        out[paste0(name, ".brier")] <- mean((score - y)^2)
        out[paste0(name, ".log_loss")] <- -mean(y * log(score) + (1 - y) * log1p(-score))
        calibration <- glm(y ~ qlogis(score), family = binomial(), control = glm.control(epsilon = 1e-12))
        if (!calibration$converged || calibration$boundary) stop("Calibration fit failed")
        out[paste0(name, ".calibration_intercept")] <- coef(calibration)[1]
        out[paste0(name, ".calibration_slope")] <- coef(calibration)[2]
        pred <- score >= 0.5
        out[paste0(name, ".tp")] <- sum(pred & y == 1)
        out[paste0(name, ".fp")] <- sum(pred & y == 0)
        out[paste0(name, ".tn")] <- sum(!pred & y == 0)
        out[paste0(name, ".fn")] <- sum(!pred & y == 1)
        bins <- sort(unique(score))
        for (i in seq_along(bins)) {
            selected <- score == bins[i]
            key <- paste0(name, ".bin_", i)
            out[paste0(key, ".forecast")] <- bins[i]
            out[paste0(key, ".observed")] <- mean(y[selected])
            detail[[paste0(key, ".n")]] <- sum(selected)
        }
        for (site in sort(unique(d$site))) {
            selected <- d$site == site
            out[paste(name, site, "brier", sep = ".")] <- mean((score[selected] - y[selected])^2)
            detail[[paste(name, site, "n", sep = ".")]] <- sum(selected)
            detail[[paste(name, site, "events", sep = ".")]] <- sum(y[selected])
        }
    }
    out
}

args <- commandArgs(trailingOnly = TRUE)
ids <- setdiff(args, c("--details", "--explore"))
if (length(ids) > 1 || !all(ids %in% as.character(1:10))) {
    stop("Usage: Rscript exercises.R [1-10] [--details] [--explore]")
}
if (!length(ids)) ids <- 1:10
check <- !"--explore" %in% args
if (check) expected <- read.csv(file.path(root, "expected.csv"))
results <- list()
for (number in ids) {
    detail <- new.env(parent = emptyenv())
    values <- get(paste0("exercise", number))(detail)
    if (check) {
        ref <- expected[expected$exercise == number, ]
        if (!setequal(names(values), ref$metric)) stop("The set of metrics differs from expected.csv")
        target <- ref$value[match(names(values), ref$metric)]
        bad <- abs(values - target) > 1e-8 + 1e-9 * abs(target)
        if (any(bad)) stop("Output differs from expected.csv for ", paste(names(values)[bad], collapse = ", "))
    }
    if ("--details" %in% args) {
        for (key in ls(detail)) values[paste0("detail.", key)] <- detail[[key]]
    }
    if (!all(is.finite(values))) stop("Nonfinite result")
    results[[as.character(number)]] <- data.frame(exercise = number, metric = names(values),
                                                 value = sprintf("%.17g", values))
}
write.table(do.call(rbind, results), file = stdout(), sep = ",", row.names = FALSE, quote = FALSE)
