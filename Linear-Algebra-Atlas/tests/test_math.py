import unittest

import numpy as np
from numpy.testing import assert_allclose as close

from examples import atlas as a


class Geometry(unittest.TestCase):
    def test_axes_and_bad_shapes(self):
        x, _ = a.teaching()
        self.assertEqual(x.shape, (4, 3))
        close(x @ [1, -1, 2], [14, 10, 6, 2])
        with self.assertRaises(ValueError):
            x @ np.ones(4)
        for rows in [[dict(id="S2")], [dict(id="S1"), dict(id="S1")]]:
            with self.assertRaises(ValueError):
                a.align(["S1", "S2"], rows, "id")
        with self.assertRaises(ValueError):
            a.matrix([dict(x="nan")], "x")

    def test_by_hand(self):
        x, _ = a.teaching()
        r = a.opening()
        self.assertEqual((r["rawRank"], r["rank"]), (3, 2))
        close(r["mean"], [10, 10, 4])
        xc = r["centered"]
        close(xc @ [1, 1, 0], 0)
        close(r["gram"], [[16, -16, 0], [-16, 16, 0], [0, 0, 4]])
        close(r["covariance"] * 3, r["gram"])
        close(np.linalg.eigvalsh(r["gram"]), [0, 4, 32], atol=1e-12)
        close(r["singular"], [4*np.sqrt(2), 2, 0], atol=1e-12)
        close(r["scores"][:, 0], np.array([1, 1, -1, -1]) * 2*np.sqrt(2))
        close(r["shares"], [8/9, 1/9, 0], atol=1e-14)
        close(r["error"], 4)
        close(r["fitted"], x)
        close(r["cutoff"], np.finfo(float).eps * max(xc.shape) * np.sqrt(32))

    def test_signs_and_rotations(self):
        r = a.opening()
        t, v = r["scores"], r["basis"]
        f = np.array([-1, 1])
        close((t*f) @ (v*f).T, r["centered"])
        self.assertGreater(np.linalg.norm((t*f) @ v.T - r["centered"]), 1)
        def distances(z):
            return np.linalg.norm(z[:, None] - z[None, :], axis=2)
        close(distances(t), distances(t*f))
        x = r["centered"] * [1, 1, np.sqrt(8)]
        _, _, w, s = a.decompose(x)
        close(s[:2]**2, [32, 32])
        w = w[:, :2]
        rotated = w @ np.array([[.6, -.8], [.8, .6]])
        close(rotated @ rotated.T, w @ w.T, atol=1e-14)
        self.assertGreater(np.linalg.norm(np.outer(rotated[:,0], rotated[:,0]) -
                                          np.outer(w[:,0], w[:,0])), .1)
        for basis in [rotated, w]:
            close(np.linalg.norm(x - x @ basis[:, :1] @ basis[:, :1].T)**2, 32)
            close(x @ basis @ basis.T, x)
        _, _, _, s = a.decompose(r["centered"] * [1, 1, 3])
        close(s[:2]**2, [36, 32])
        close(s[0]**2 / (s @ s), 9/17)
        _, _, _, s = a.decompose(r["centered"], True)
        close(s[:2]**2 / (s @ s), [2/3, 1/3])
        with self.assertRaises(ValueError):
            a.decompose(np.ones((3, 2)), True)

    def test_design_and_minimum_norm(self):
        x, labels = a.teaching()
        d = np.c_[np.ones(len(x)), labels]
        b1, b2 = np.array([12, -4, 0]), np.array([12, -1, -3])
        close(d @ b1, x[:, 0])
        close(d @ (b1-b2), 0)
        close(np.linalg.pinv(d) @ x[:, 0], [12, -2, -2])
        self.assertEqual(a.rank(d)[0], 2)
        self.assertEqual(a.rank(np.vstack((d, [1, 0, 1], [1, 1, 0])))[0], 3)
        close(np.linalg.solve([[2, 0], [1, 1]], [4, 3]), [2, 1])

    def test_solver_stability(self):
        for delta in [1e-3, 1e-7, 0]:
            d, b, e = a.fit(delta)
            ref = np.linalg.lstsq(d, [3.5, -1.5, .5, -2.5], rcond=None)[0]
            # Forward error grows with conditioning. Test projections at the scale of D and b.
            tol = 64 * a.EPS * max(d.shape) * np.linalg.norm(d) * max(1, np.linalg.norm(b))
            close(d.T @ e, 0, atol=tol)
            close(d @ b, d @ ref, atol=tol, rtol=0)
            close(np.linalg.norm(e), 1 if delta else np.sqrt(5), atol=tol)
            close(b, [2 - 1/delta, 1/delta] if delta else [1, 1], rtol=1e-7)
        self.assertGreater(a.ridge(0)["norm"], a.ridge(1)["norm"])

    def test_ridge_normal_equations(self):
        # Compare the augmented least-squares fit with the unscaled objective in the reader.
        for lam in (0, .01, .1, .5, 1, 4, 10, 100):
            fit = a.ridge(lam)
            b = fit["slopes"]
            close(fit["intercept"], 3)
            gram = np.array([[4, 4], [4, 4.16]]) + lam * np.eye(2)
            close(gram @ b, [8, 8.8])
            close(fit["residual"]**2 + lam * fit["norm"]**2, 21 - b @ [8, 8.8])
        close(a.ridge(0)["slopes"], [-3, 5])

    def test_nonnegative_factor_symmetry_and_sketch(self):
        w, h = np.array([[1, 2], [3, 1]]), np.array([[2, 1, 0], [1, 0, 2]])
        close(w @ h, (w[:, ::-1]*[2, 1]) @ (h[::-1] / np.array([[2], [1]])))
        xc = a.opening()["centered"]
        approx = a.sketch(xc)
        self.assertEqual(a.rank(approx)[0], 1)
        close(np.sum((approx - xc)**2), 6.47114361695)
        self.assertGreater(np.sum((approx - xc)**2), a.opening()["error"])

    def test_gradient_and_mask(self):
        _, g, estimated = a.gradient()
        close(g, estimated, atol=1e-8)
        p, output = a.attention([1, 0], [True, False, True])
        close(p, [.5, 0, .5])
        close(output, 5)
        with self.assertRaises(ValueError):
            a.attention([1, 0], [False]*3)

    def test_sparse_and_graph(self):
        self.assertEqual(a.storage(100000, 20000, .01), (16000000000, 240400004))
        implicit, dense = a.sparse_product()
        close(implicit, dense, atol=1e-14)
        close(dense, [2, 1, -3])
        for k in [1, 2]:
            for bridge in [False, True]:
                adj, lap, walk = a.graph(k, bridge)
                close(adj, adj.T)
                close(lap.sum(1), 0)
                close(walk.sum(1), 1)
                close(walk[-1], np.eye(len(walk))[-1])
                self.assertEqual(len(adj) - a.rank(lap)[0], 2 if bridge else 3)
                self.assertTrue(np.min(walk) >= 0)

    def test_variance_signal(self):
        result = a.signal()
        close([r["sse"] for r in result], [404, 4, 0], atol=1e-12)
        close([r["mse"] for r in result], [1, 1, 0], atol=1e-12)
