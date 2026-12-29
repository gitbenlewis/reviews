"""Optional, networked reconstruction. The normal build uses the bundled CSVs."""
import csv
import hashlib
import io
from pathlib import Path
import random
import subprocess
import tarfile
import tempfile
import zipfile

HERE = Path(__file__).resolve().parent
WINE = 'https://archive.ics.uci.edu/static/public/109/wine.zip'
AIR = 'https://bioconductor.org/packages/3.24/data/experiment/src/contrib/airway_1.34.0.tar.gz'


def fetch(url, digest):
    data = subprocess.check_output(['curl', '--fail', '--silent', '--show-error', '--location', url])
    if hashlib.sha256(data).hexdigest() != digest:
        raise ValueError(f'Review source version before replacing extract from {url}')
    return data


def wine(out):
    raw = fetch(WINE, '2bae62c4481220623579d4c4fb36b55652b6b75e06e49fa1981b8198362dfdab')
    with zipfile.ZipFile(io.BytesIO(raw)) as archive:
        rows = list(csv.reader(archive.read('wine.data').decode('ascii').splitlines()))
    names = ['alcohol', 'malic_acid', 'ash', 'alcalinity_of_ash', 'magnesium', 'total_phenols',
             'flavanoids', 'nonflavanoid_phenols', 'proanthocyanins', 'color_intensity', 'hue',
             'od280_od315', 'proline']
    ids = [f'W{i:03d}' for i in range(1, len(rows) + 1)]
    folds = {}
    rng = random.Random(1701)
    for label in sorted({row[0] for row in rows}):
        group = [key for key, row in zip(ids, rows) if row[0] == label]
        rng.shuffle(group)
        for j, key in enumerate(group):
            size = round(len(group) / 5)
            folds[key] = 'test' if j < size else str(1 + (j - size) % 5)
    with (out / 'wine.csv').open('w', newline='') as stream:
        writer = csv.writer(stream, lineterminator='\n')
        writer.writerow(['id', 'class', 'fold', *names])
        for key, (label, *values) in zip(ids, rows):
            writer.writerow([key, label, folds[key], *values])


def airway(out):
    raw = fetch(AIR, 'e317068add8ee4e27089712e4c131dbee21452622781700fb08ce2a946e189bd')
    with tempfile.TemporaryDirectory(dir=out) as tmp, tarfile.open(fileobj=io.BytesIO(raw)) as archive:
        for path in ['DESCRIPTION', 'data/airway.RData', 'inst/extdata/GSE52778_series_matrix.txt',
                     'inst/extdata/SraRunInfo_SRP033351.csv', 'inst/extdata/sample_table.csv']:
            p = Path(tmp, path)
            p.parent.mkdir(exist_ok=True, parents=True)
            p.write_bytes(archive.extractfile('airway/' + path).read())
        subprocess.run(['Rscript', '--vanilla', HERE / 'extract_airway.R', out], cwd=tmp, check=True)


if __name__ == '__main__':
    with tempfile.TemporaryDirectory(dir=HERE) as tmp:
        dest = Path(tmp)
        wine(dest)
        airway(dest)
        for path in sorted(dest.glob('*.csv')):
            original = HERE / path.name
            if original.exists() and original.read_bytes() != path.read_bytes():
                raise ValueError(f'Retrieved data differ from {path.name}')
            if not original.exists():
                original.write_bytes(path.read_bytes())
            print(path.name, hashlib.sha256(path.read_bytes()).hexdigest())
