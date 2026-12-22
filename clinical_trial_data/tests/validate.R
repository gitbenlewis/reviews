# Run as node tests/scenarios.cjs | Rscript --vanilla tests/validate.R
suppressPackageStartupMessages(library(survival))
scenarios <- jsonlite::fromJSON(paste(readLines(file("stdin"), warn=FALSE),collapse=""), simplifyVector=FALSE)
errors <- c()
nsteps <- nfits <- ncomp <- naalen <- 0L
check_equal <- function(a,b,label,tol=1e-8) {
  if(length(a)!=length(b) || !identical(is.na(as.numeric(a)), is.na(as.numeric(b)))) stop(label, " lengths or missing values differ")
  err <- max(0, abs(a-b),na.rm=TRUE)
  if(err > tol) stop(label, " | difference ", err)
  errors <<- c(errors,err)
}
frame <- function(x) as.data.frame(do.call(rbind, lapply(x,unlist)))
for(s in scenarios) {
  tag <- paste(s$scenario,s$endpoint)
  d <- frame(s$data)
  for(g in 0:1) {
    a <- d[d$arm==g,]
    r <- survfit(Surv(t,status)~1, data=a, conf.type="log-log")
    expected <- if(g==1) s$test else s$control
    k <- frame(expected$steps)
    check_equal(k$time,r$time,tag)
    check_equal(k$n,r$n.risk,tag)
    check_equal(k$d,r$n.event,tag)
    check_equal(k$c,r$n.censor,tag)
    check_equal(k$S,r$surv,tag)
    for(field in c("lower","upper")) {
      interior <- r$surv>0 & r$surv<1
      check_equal(k[[field]][interior],r[[field]][interior],tag)
      check_equal(k[[field]][!interior],r$surv[!interior],tag)
    }
    first <- which(r$surv<=0.5+1e-14)
    check_equal(expected$median, if(length(first)) r$time[first[1]] else NULL,tag)
    nsteps <- nsteps+nrow(k)
    nfits <- nfits+1L
    if (s$endpoint=="RFS" && sum(a$status)==0) {
      check_equal(k$relapse,rep(0,nrow(k)),tag)
      check_equal(k$deathCif,rep(0,nrow(k)),tag)
    } else if (s$endpoint=="RFS") {
      a$event <- factor(a$cause, levels=0:2,labels=c("censor","relapse","death"))
      aj <- survfit(Surv(t,event)~1, data=a)
      check_equal(k$relapse,aj$pstate[,"relapse"],tag)
      check_equal(k$deathCif,aj$pstate[,"death"],tag)
      naalen <- naalen+1L
    }
  }
  test <- survdiff(Surv(t,status)~arm,data=d,rho=0)
  check_equal(s$chi,test$chisq,tag)
  check_equal(s$p,pchisq(test$chisq,df=1,lower.tail=FALSE),tag)
  if(!is.null(s$cox)){
    fit <- coxph(Surv(t,status)~arm,data=d,ties="breslow",control=coxph.control(eps=1e-11,toler.chol=1e-13))
    check_equal(s$cox$beta,unname(coef(fit)),tag)
    check_equal(s$cox$se,sqrt(diag(vcov(fit))),tag)
    check_equal(s$cox$hr,exp(coef(fit)),tag)
    check_equal(c(s$cox$lower,s$cox$upper),as.numeric(exp(confint(fit))),tag)
    ncomp <- ncomp+1L
  }
}
cat(sprintf("survival %s | %d scenarios | %d KM fits, %d time rows | %d log-rank tests | %d estimable Cox fits | %d Aalen-Johansen fits | max absolute difference %.4g\n", packageVersion("survival"),length(scenarios),nfits,nsteps,length(scenarios),ncomp,naalen,max(errors)))
