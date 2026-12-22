"""The kurta's shape, copied from ../build/parts.py for pack8.py."""
import numpy as np


def ss(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def sup(t, n):
    c, s = np.cos(t), np.sin(t)
    return np.sign(c) * np.abs(c) ** (2 / n), np.sign(s) * np.abs(s) ** (2 / n)


KY = np.array([0.166, 0.21, 0.26, 0.31, 0.36, 0.41, 0.45, 0.48, 0.505, 0.522, 0.536, 0.546, 0.553, 0.556])
KX = np.array([0.1165, 0.1135, 0.108, 0.101, 0.0935, 0.0865, 0.084, 0.085, 0.0850, 0.0790, 0.0690, 0.0575, 0.0440, 0.030])
KF = np.array([0.112, 0.112, 0.110, 0.107, 0.101, 0.094, 0.089, 0.085, 0.080, 0.074, 0.066, 0.058, 0.049, 0.040])
KB = np.array([-0.075, -0.073, -0.069, -0.063, -0.055, -0.047, -0.043, -0.041, -0.039, -0.035, -0.029, -0.022, -0.016, -0.010])
from scipy.interpolate import PchipInterpolator as PI
kx, kf, kb = PI(KY, KX), PI(KY, KF), PI(KY, KB)


def torso(y, t):
    cx, sx = sup(t, 2.35)
    f_, b_ = kf(y), kb(y)
    return np.stack([kx(y) * cx, y * np.ones_like(cx), (f_ + b_) / 2 + (f_ - b_) / 2 * sx], -1)


def scoop(x, y, z):
    """below 0: cloth; above 0: the open neck. A round neckline, lower in front than behind."""
    low = np.where(z > 0.018, 0.0455, 0.020)
    low = 0.020 + (0.0455 - 0.020) * ss(-0.02, 0.045, z)
    return 1 - np.sqrt((x / 0.0565) ** 2 + (np.minimum(y - 0.5575, 0) / low) ** 2)


