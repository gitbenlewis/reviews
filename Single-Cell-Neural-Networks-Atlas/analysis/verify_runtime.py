"""Verify import paths, likelihood conventions and a small tensor trace on CPU."""
import argparse
from importlib import import_module
from importlib.metadata import version
from pathlib import Path
import json
import math
import sys

import numpy as np
import torch
import scvi
from scvi.distributions import NegativeBinomial, ZeroInflatedNegativeBinomial

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "examples"))
from likelihood import kl_normal, mixture

PACKAGES = ("scvi-tools", "torch", "pyro-ppl", "lightning", "scanpy", "anndata", "mudata",
            "numpy", "scipy", "pandas", "h5py", "scikit-learn", "numba")



def law_examples():
    """Check tagged loss components on synthetic values without fitting additional models."""
    from types import SimpleNamespace

    from scvi import REGISTRY_KEYS
    from scvi.distributions import BetaBinomial
    from scvi.module._multivae import MULTIVAE, mix_modalities
    from scvi.module._peakvae import PEAKVAE

    zero = torch.zeros((2,1),dtype=torch.float64)
    ones = torch.ones_like(zero)
    both = torch.tensor([True,True])
    first = torch.tensor([True,False])
    absent = torch.zeros_like(first)
    mixed = mix_modalities((ones,5*ones,zero),(both,first,absent),
                           torch.zeros((2,3),dtype=torch.float64))
    assert torch.allclose(mixed,torch.tensor([[3.],[1.]],dtype=mixed.dtype))
    # Directly exercise the version's paired-modality penalty. The helper receives sqrt(variance).
    distance=MULTIVAE._compute_mod_penalty(
        SimpleNamespace(modality_penalty="Jeffreys"),(zero,4*ones),(2*ones,4*ones),
        (zero,ones),both,first,absent)
    assert torch.allclose(distance,torch.tensor([2.,0.],dtype=distance.dtype))

    peak = PEAKVAE(n_input_regions=1,n_hidden=4,n_latent=1)
    x = torch.tensor([[1.],[4.]],dtype=torch.float64)
    q = torch.distributions.Normal(ones,ones)
    with torch.inference_mode():
        outcome=peak.loss({REGISTRY_KEYS.X_KEY:x},{"qz":q,"d":ones.float()*.5},{"px":ones.float()*.8})
    # The default region factor is initialized at logit zero, giving probability .5.
    assert math.isclose(outcome.loss.item(),-4*math.log(.2)+1,abs_tol=1e-6)

    distribution=BetaBinomial(total_count=ones*20,mu=ones*.2,gamma=ones*.1)
    pmf=distribution.log_prob(torch.arange(21,dtype=torch.float64).reshape(21,1,1)).exp()[:,0,0]
    variance=((torch.arange(21)-4)**2*pmf).sum().item()
    assert math.isclose(variance,20*.2*.8*(1+19*.1),abs_tol=1e-6)
    return dict(multivi_mean=mixed.ravel().tolist(),multivi_penalty=distance.tolist(),
                peakvi_loss=outcome.loss.item(),beta_binomial_variance=variance,
                beta_binomial_p0=pmf[0].item())


def check():
    imports = {}
    for namespace in ("scvi.model", "scvi.external"):
        module = import_module(namespace)
        for name in sorted(module.__all__):
            if not name[0].isupper() or name == "JointEmbeddingVAE":
                continue
            cls = getattr(module, name)
            imports[f"{namespace}.{name}"] = cls.__module__
    pairs = []
    for mu, pi in [(4, 0), (4, .25), (16/3, .25)]:
        t = lambda a: torch.tensor(float(a), dtype=torch.float64)
        law = (ZeroInflatedNegativeBinomial(mu=t(mu), theta=t(2), zi_logits=t(math.log(pi/(1-pi))))
               if pi else NegativeBinomial(mu=t(mu), theta=t(2)))
        for x in (0, 1, 4):
            observed = law.log_prob(t(x)).exp().item()
            assert math.isclose(observed, mixture(x, mu, 2, pi), abs_tol=1e-7)
            pairs.append(dict(mu=mu, gate=pi, x=x, probability=observed))
    normal = torch.distributions.Normal
    kl = torch.distributions.kl_divergence(normal(1., 1.), normal(0., 1.)).item()
    assert math.isclose(kl, kl_normal(1, 1))
    torch.manual_seed(912)
    m = scvi.module.VAE(n_input=5, n_batch=1, n_hidden=8, n_latent=2, gene_likelihood="zinb")
    m.eval()
    x = torch.tensor([[5., 1., 0., 0., 2.], [0., 3., 1., 2., 0.]])
    b = torch.zeros((2, 1), dtype=torch.long)
    with torch.inference_mode():
        q = m.inference(x, b)
        p = m.generative(z=q["qz"].loc, library=q["library"], batch_index=b)
        px = p["px"]
        assert torch.allclose(px.mu.sum(1), x.sum(1))
        assert torch.allclose(px.mean, px.mu * (1 - px.zi_probs))
        assert q["qz"].loc.shape == (2, 2)
        assert torch.isfinite(px.log_prob(x)).all()
        trace = dict(counts=x.tolist(), location=q["qz"].loc.tolist(),
                     variance=q["qz"].variance.tolist(), fractions=px.scale.tolist(),
                     mu=px.mu.tolist(), pi=px.zi_probs.tolist(), marginal=px.mean.tolist(),
                     theta=px.theta.tolist())
    return dict(python=sys.version.split()[0], packages={p:version(p) for p in PACKAGES},
                imports=imports, probabilities=pairs, kl=kl, trace=trace, law_examples=law_examples())


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("output", type=Path)
    opts = parser.parse_args()
    result = check()
    opts.output.write_text(json.dumps(result, ensure_ascii=False, indent=2, allow_nan=False)+"\n")
    print(len(result["imports"]), "classes,", len(result["probabilities"]), "PMFs checked")
