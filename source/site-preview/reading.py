"""Apply line edits to the manuscripts without writing to the source folders."""
from pathlib import Path


def reading_copy(path, slug):
    text = path.read_text(encoding='utf-8')
    patch = Path(__file__).parent / 'copy' / (slug + '.patch')
    if not patch.is_file():
        return text
    lines = text.splitlines()
    for edit in patch.read_text(encoding='utf-8').strip().split('\n\n'):
        before, after = edit.splitlines()
        if not before.startswith('-') or not after.startswith('+'):
            raise ValueError(f'Invalid copy edit for {slug}')
        original, replacement = before[1:], after[1:]
        if (not original or lines.count(original) != 1 or
                any(line.startswith(('#', '![', '---')) for line in (original, replacement))):
            raise ValueError(f'Check the copy edit for {slug} at {original[:40]}')
        lines[lines.index(original)] = replacement
    return '\n'.join(lines)
