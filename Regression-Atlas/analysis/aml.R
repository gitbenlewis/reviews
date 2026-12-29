# Independent fits on the same fictional ADaM keys. Run from the evidence folder.
library(survival)
library(jsonlite)
read <- function(name) read.csv(file.path("data/inputs/aml",paste0(name,".csv")))
p <- subset(read("ADSL"),ITTFL=="Y")
r <- subset(read("ADRS"),ANL01FL=="Y")
t <- read("ADTTE")
keys <- c("STUDYID","USUBJID")
p$age10 <- (p$AGE-60)/10
p$experimental <- as.integer(p$TRT01P=="Experimental")
link <- function(source,code) {
  z <- subset(source,PARAMCD==code)
  stopifnot(!anyDuplicated(z[keys]),!anyDuplicated(p[keys]))
  out <- merge(p,z,by=keys)
  stopifnot(nrow(out)==nrow(p))
  out
}
termsOf <- function(fit) list(beta=unname(coef(fit)),se=unname(sqrt(diag(vcov(fit)))))
out <- list()
for (code in c("RESP","CR")) {
  dat <- link(r,code)
  stopifnot(all(dat$AVALC %in% c("Y","N")))
  fit <- glm(I(AVALC=="Y") ~ age10 + experimental,data=dat,family=binomial("logit"),control=glm.control(epsilon=1e-12))
  stopifnot(fit$converged)
  out[[code]] <- termsOf(fit)
}
for (code in c("OS","EFS")) {
  dat <- link(t,code)
  stopifnot(all(dat$STARTDT==dat$RANDDT),all(dat$AVAL==dat$ADT-dat$STARTDT+1))
  fit <- coxph(Surv(AVAL,CNSR==0) ~ age10 + experimental,data=dat,ties="efron",x=TRUE)
  out[[code]] <- termsOf(fit)
  out[[code]]$ph <- unname(cox.zph(fit, transform="km")$table[,"p"])
  out[[code]]$km <- lapply(c("Control","Experimental"),function(a) {
    mod <- survfit(Surv(AVAL,CNSR==0) ~ 1,data=dat[dat$TRT01P==a,])
    unname(mod$surv)
  })
}
if ("--contrasts" %in% commandArgs(TRUE)) {
  cat("endpoint,term,beta,se,ratio,lower,upper\n")
  for (code in names(out)) {
    b <- tail(out[[code]]$beta,2)
    se <- tail(out[[code]]$se,2)
    for (j in 1:2) {
      half <- qnorm(.975)*se[j]
      vals <- c(b[j],se[j],exp(b[j]),exp(b[j]-half),exp(b[j]+half))
      cat(code,c("age10","experimental")[j],paste(sprintf("%.9f",vals),collapse=","),sep=",")
      cat("\n")
    }
  }
} else {
  cat(toJSON(out,auto_unbox=TRUE,digits=NA))
}
