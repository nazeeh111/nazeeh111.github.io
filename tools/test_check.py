"""Exercise failures without mutating the published files."""

from pathlib import Path
from shutil import copytree
from tempfile import TemporaryDirectory
import unittest

from check import ROOT, check


class PublicationChecks(unittest.TestCase):
    def setUp(self):
        temp = TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name)
        for name in ('404.html', 'index.html'):
            (self.root / name).write_bytes((ROOT / name).read_bytes())
        copytree(ROOT / 'research', self.root / 'research')
        if (ROOT / 'papers').is_dir():
            copytree(ROOT / 'papers', self.root / 'papers')
        self.home = self.root / 'index.html'
        self.mirror = self.root / 'research/index.html'

    def test_drift_requires_explicit_sync(self):
        self.mirror.write_text('unreconciled')
        with self.assertRaisesRegex(ValueError, 'indexes differ'):
            check(self.root)
        self.assertEqual(self.mirror.read_text(), 'unreconciled')
        check(self.root, sync=True)
        self.assertEqual(self.home.read_bytes(), self.mirror.read_bytes())

    def test_pdf_page_links(self):
        pdf = self.root / 'research' / 'example.pdf'
        pdf.write_bytes(b'%PDF-1.7')
        original = self.home.read_text()
        for fragment in ('page=2', 'page=0', 'page=-3', 'page=', 'bad'):
            link = f'<a href="/research/example.pdf#{fragment}">Read</a>'
            self.home.write_text(original.replace('</main>', link + '</main>'))
            if fragment == 'page=2':
                check(self.root, sync=True)
            else:
                with self.assertRaisesRegex(ValueError, 'unresolved fragment'):
                    check(self.root, sync=True)

    def test_nested_lab_anchor(self):
        check(self.root)
        lab = self.root / 'research/algofoundry/probes/index.html'
        lab.write_text(lab.read_text().replace('id="learn"', 'id="misspelled"'))
        with self.assertRaisesRegex(ValueError, 'unresolved fragment'):
            check(self.root)

    def test_invalid_source_never_replaces_mirror(self):
        marker = '<!-- test -->'
        for invalid, message in [
            ('<div id="top"></div>', 'duplicate id'),
            ('<a href="/research/phaseglass-quantum/#missing">a</a>', 'unresolved fragment'),
            ('<a href="/research/absent.pdf">a</a>', 'missing'),
            ('<a href="https://github.com/nazeeh111/open-physics/blob/main/a.pdf">a</a>', 'fixed revision'),
            ('<a href="https://github.com/nazeeh111/open-physics/raw/main/a.pdf">a</a>', 'fixed revision'),
            ('<a href="https://raw.githubusercontent.com/nazeeh111/open-physics/main/a.pdf">a</a>', 'fixed revision'),
            ('<li class="paper" id="sample"></li>', 'matching permalink'),
        ]:
            with self.subTest(invalid=invalid):
                original = self.mirror.read_text()
                self.home.write_text(original.replace('</main>', marker + invalid + '</main>'))
                with self.assertRaisesRegex(ValueError, message):
                    check(self.root, sync=True)
                self.assertEqual(self.mirror.read_text(), original)


if __name__ == '__main__':
    unittest.main()
