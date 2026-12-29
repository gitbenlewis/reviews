# Run at the atlas root after analysis/prepare.py. Keep individual rows in the cache.
library(survival)
library(jsonlite)
cache <- Sys.getenv("REGRESSION_CACHE", ".cache")
src <- read.csv(file.path(cache, "lung.csv"))
part <- read.csv("data/splits/lung.csv")
d <- src[part$row, c("time","status","age","sex")]
stopifnot(all(complete.cases(d)), all(d$status %in% 1:2), all(d$sex %in% 1:2), !anyDuplicated(part$row))
d <- transform(d, event = as.integer(status == 2), decade = (age - 60)/10, female = as.integer(sex == 2))
fit <- function(dat) coxph(Surv(time, event) ~ decade + female, data=dat, ties="efron", x=TRUE)
full <- fit(d)
years <- coxph(Surv(time,event) ~ age + female, data=d, ties="efron")
stopifnot(abs(coef(full)[1] - 10 * coef(years)[1]) < 1e-7)
curve <- function(model, t) {
  hazard <- basehaz(model, newdata=data.frame(decade=0, female=0))
  c(0, hazard$hazard)[1 + findInterval(t,hazard$time)]
}
diagnostic <- function(mod) {
  ph <- cox.zph(mod, transform="km")
  # Equal numbers of events per bin up to rounding. Display binned scaled residuals + beta.
  group <- cut(seq_along(ph$time), breaks=10, labels=FALSE)
  out <- aggregate(cbind(day=ph$time,ph$y),list(bin=group),mean)
  list(p=unname(ph$table[,"p"]), trends=out)
}
h <- c(180,365)
grid <- sort(unique(c(0,seq(30,720,30),h)))
curved <- update(full, . ~ . + I(decade^2), data=d)
influence <- residuals(full,type="dfbetas")
est <- cbind(beta=coef(full), se=sqrt(diag(vcov(full))), hr=exp(coef(full)),
             exp(confint(full)))
colnames(est) <- c("beta","se","hr","lower","upper")
folds <- lapply(sort(unique(part$fold)), function(i) {
  train <- d[part$fold != i,]
  model <- fit(train)
  list(fold=i, n=nrow(train), events=sum(train$event), support=sapply(h, function(t) sum(train$time>=t)),
       coefficients=unname(coef(model)), H0=curve(model,h))
})
# A fixed covariate with a known change in its hazard ratio at month four.
set.seed(221)
n <- 900
x <- rbinom(n,1,.5)
u <- rexp(n)
first <- .10 * ifelse(x==1,3,1)
next.rate <- .10 * ifelse(x==1,.35,1)
t <- ifelse(u<=first*4, u/first, 4+(u-4*first)/next.rate)
censor <- runif(n,8,24)
sim <- data.frame(time=pmin(t,censor), event=as.integer(t<=censor), x=x)
miss <- coxph(Surv(time,event) ~ x, data=sim, ties="efron",x=TRUE)
pieces <- survSplit(Surv(time,event) ~ x, data=sim, cut=4, episode="period")
halves <- lapply(1:2, function(i) {
  m <- coxph(Surv(tstart,time,event) ~ x,data=pieces[pieces$period==i,],ties="efron")
  c(hr=unname(exp(coef(m))), events=m$nevent)
})
out <- list(n=nrow(d), events=sum(d$event), excluded=nrow(src)-nrow(d),
            estimates=as.data.frame(est), yearHR=unname(exp(coef(years)[1])),
            ph=diagnostic(full), loglik=full$loglik, ageCurveLR=2*(curved$loglik[2]-full$loglik[2]),
            maxDFBETAS=unname(apply(abs(influence),2,max)), days=grid,H0=curve(full,grid),
            atRisk=sapply(grid,function(t) sum(d$time>=t)), horizons=h, folds=folds,
            simulation=list(n=n, events=miss$nevent, trueHR=c(3,.35), fitted=halves,
                            commonHR=unname(exp(coef(miss))),ph=diagnostic(miss)))
write_json(out,file.path(cache,"survival-fit.json"),auto_unbox=TRUE,pretty=TRUE,digits=NA)
