# Refit the public, four-label Ji tutorial with its participant term.
suppressPackageStartupMessages({
  library(SingleCellExperiment)
  library(nichenetr)
  library(multinichenetr)
  library(dplyr)
})
args <- commandArgs(TRUE)
src <- function(name) file.path(args[1], name)
tmp <- function(name) file.path(args[2], paste0("multi-", name, ".rds"))
options(warn = 1)
set.seed(29)
Bio <- BiocParallel::SerialParam()
BiocParallel::register(Bio)
symbol <- function(x) make.names(convert_alias_to_symbols(x, "human", verbose = FALSE))
contrast <- tibble(contrast = c("Tumor-Normal", "Normal-Tumor"), group = c("Tumor", "Normal"))
if (args[3] == "design") {
  # Preserve the tutorial cell labels and use the full original RNA feature set.
  cd0 <- colData(readRDS(src("sce_subset_scc.rds")))
  gc()
  audit <- function(file) file.path(args[2], file)
  keys <- read.delim(audit("audit-cells.tsv"))
  genes <- readLines(audit("raw-genes.txt"))
  stopifnot(identical(rownames(cd0), keys$key), !anyDuplicated(keys$key), !anyDuplicated(genes))
  int <- function(name) {
    file <- audit(paste0("raw-", name, ".i32"))
    readBin(file, "integer", n = file.size(file)/4, size = 4, endian = "little")
  }
  mat <- Matrix::sparseMatrix(j = int("j"), p = int("p"), x = as.numeric(int("v")),
                              index1 = FALSE, dims = c(length(genes), nrow(keys)),
                              dimnames = list(genes, keys$key))
  stopifnot(all(Matrix::colSums(mat) == scan(audit("raw-sums.txt"), quiet = TRUE)))
  sce <- SingleCellExperiment(assays = list(counts = mat), colData = cd0)
  rm(mat, cd0)
  sce <- makenames_SCE(alias_to_symbol_SCE(sce, "human"))
  cd <- as.data.frame(colData(sce))
  types <- unique(cd$celltype_alt)
  unit <- unique(cd[, c("sample_id", "patient", "tum.norm")])
  stopifnot(!anyDuplicated(unit$sample_id), all(table(unit$patient, unit$tum.norm) == 1))
  count <- table(cd$sample_id, cd$celltype_alt)[unit$sample_id, , drop = FALSE]
  support <- lapply(colnames(count), function(k) {
    dat <- droplevels(unit[count[, k] >= 5, ])
    mm <- model.matrix(~ 0 + factor(tum.norm) + factor(patient), dat)
    stopifnot(qr(mm)$rank == ncol(mm), nrow(mm) > ncol(mm))
    list(label = k, libraries = nrow(dat), cells = sum(count[, k]), rank = qr(mm)$rank,
         pairs = sum(rowSums(table(dat$patient, dat$tum.norm)) == 2),
         equal = sum(count[, k] == 5), residual = nrow(mm) - ncol(mm))
  })
  print(support)
  ids <- list(sce = sce, sample_id = "sample_id", group_id = "tum.norm",
              celltype_id = "celltype_alt", min_cells = 5, batches = NA)
  scope <- list(senders_oi = types, receivers_oi = types)
  abundance <- do.call(get_abundance_info, c(ids, scope))
  fraction <- do.call(get_frac_exprs, c(ids, list(fraction_cutoff = .05, min_sample_prop = .5)))
  genes <- unique(fraction$expressed_df$gene[fraction$expressed_df$expressed])
  stopifnot(length(genes) > 0)
  ids$sce <- sce[genes, ]
  metadata <- as_tibble(cd) %>% distinct(sample = sample_id, group = tum.norm)
  message("Filtered matrix: ", paste(dim(ids$sce), collapse = " x "))
  lr <- readRDS(src("lr_network_human_allInfo_30112033.rds")) %>%
    transmute(ligand = symbol(ligand), receptor = symbol(receptor)) %>% distinct()
  lt <- readRDS(src("ligand_target_matrix_nsga2r_final.rds"))
  lr <- filter(lr, ligand %in% symbol(colnames(lt)))
  rm(lt)
  gc()
  info <- do.call(process_abundance_expression_info,
                  c(ids, scope, list(lr_network = lr, frq_list = fraction, abundance_info = abundance)))
  de <- do.call(get_DE_info, c(ids, list(covariates = "patient",
                                        contrasts_oi = "'Tumor-Normal','Normal-Tumor'",
                                        expressed_df = fraction$expressed_df)))
  out <- de$celltype_de$de_output_tidy
  print(table(out$cluster_id, out$contrast))
  stopifnot(setequal(types, unique(out$cluster_id)), setequal(contrast$contrast, unique(out$contrast)))
  pairs <- do.call(combine_sender_receiver_de, c(scope, list(sender_de = out, receiver_de = out, lr_network = lr)))
  saveRDS(list(de = out, types = types, support = support, info = info, pairs = pairs,
               lr = lr, meta = metadata, filtered = length(genes)), tmp("design"))
} else if (args[3] == "activity") {
  d <- readRDS(tmp("design"))[c("de", "types", "lr")]
  gc()
  lt <- readRDS(src("ligand_target_matrix_nsga2r_final.rds"))
  rownames(lt) <- symbol(rownames(lt))
  colnames(lt) <- symbol(colnames(lt))
  lt <- lt[, unique(d$lr$ligand)]
  message("Prior dimensions: ", paste(dim(lt), collapse = " x "), ", duplicate rows: ", sum(duplicated(rownames(lt))))
  gc()
  a <- get_ligand_activities_targets_DEgenes(receiver_de = d$de, receivers_oi = d$types,
         ligand_target_matrix = lt, logFC_threshold = .75, p_val_threshold = .05,
         p_val_adj = FALSE, top_n_target = 250, verbose = TRUE, n.cores = 1)
  saveRDS(a, tmp("activity"))
} else if (args[3] == "prioritize") {
  d <- readRDS(tmp("design"))
  a <- readRDS(tmp("activity"))
  pr <- generate_prioritization_tables(sender_receiver_info = d$info$sender_receiver_info,
          sender_receiver_de = d$pairs, ligand_activities_targets_DEgenes = a,
          contrast_tbl = contrast, sender_receiver_tbl = distinct(d$pairs, sender, receiver),
          grouping_tbl = d$meta, scenario = "regular", fraction_cutoff = .05,
          abundance_data_receiver = d$info$abundance_data_receiver,
          abundance_data_sender = d$info$abundance_data_sender, ligand_activity_down = FALSE)
  print(names(pr$group_prioritization_tbl))
  print(names(d$de))
  print(names(a))
  saveRDS(pr, tmp("priority"))
}
