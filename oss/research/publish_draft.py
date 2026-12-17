"""Open or extend a single draft. Never push to main or rewrite history."""
import json
import os
from pathlib import Path
import subprocess
import re

from audit import doi

BRANCH = 'codex/research-decline-draft-335a4d1'
FILE = 'oss/research/works.json'
BOT = '41898282+github-actions[bot]@users.noreply.github.com'
TITLE = '[Temporary verification] Update Research with verified publication records'
MARK = '<!-- research-citations -->'


def git(*args):
    return subprocess.check_output(['git', '-c', 'credential.helper=!gh auth git-credential',
                                    *args], text=True, encoding='utf8').strip()


def check_branch(base, tip):
    if git('diff','--name-only',base+'...'+tip) != FILE:
        raise ValueError('Unexpected files in the draft')
    if set(git('log','--format=%ae',base+'..'+tip).splitlines()) != {BOT}:
        raise ValueError('Manual commits detected. Preserve them for review.')
    previous = json.loads(git('show',tip+':'+FILE))
    proposed = json.loads(Path(FILE).read_text(encoding='utf8'))
    if any(row not in proposed for row in previous):
        raise ValueError('Draft contains changes that cannot be safely regenerated.')


def history(repo):
    query = f'repos/{repo}/pulls?state=all&base=codex/research-decline-335a4d1&per_page=100'
    pages = json.loads(subprocess.check_output(['gh', 'api', '--paginate', '--slurp', query]))
    return [p for page in pages for p in page
            if p['head']['label'] == 'onerkoray:' + p['head']['ref']
            and re.fullmatch(re.escape(BRANCH) + r'(?:-[0-9]+)?', p['head']['ref'])]


def records_at(rev):
    return json.loads(git('show', rev + ':' + FILE))


def rejected(pr):
    # The pull ref survives deletion of its branch. Never check out PR code.
    tip = pr['head']['sha']
    if not git_has_commit(tip):
        git('fetch', '--no-tags', 'origin', 'refs/pull/' + str(pr['number']) + '/head')
        if git('rev-parse', 'FETCH_HEAD') != tip:
            raise ValueError('Closed proposal changed during lookup')
    ancestor = git('merge-base', pr['base']['sha'], tip)
    return identifiers(records_at(tip)) - identifiers(records_at(ancestor))


def git_has_commit(sha):
    return subprocess.run(['git', 'cat-file', '-e', sha + '^{commit}'],
                          stderr=subprocess.DEVNULL).returncode == 0


def identifiers(rows):
    return {doi(item['doi']) for row in rows for item in [row, *row.get('editions', [])]}


def route(pulls):
    opened = [p for p in pulls if p['state'] == 'open']
    if len(opened) > 1:
        raise ValueError('Multiple active proposals need review')
    ignored = set()
    for p in pulls:
        if p['user']['login'] != 'github-actions[bot]' or MARK not in (p['body'] or ''):
            raise ValueError('Unknown proposal on reserved branch')
        if p['state'] == 'closed' and not p['merged_at']:
            ignored.update(rejected(p))
    active = opened[0] if opened else None
    if active:
        branch = active['head']['ref']
    elif pulls:
        branch = BRANCH + '-' + str(max(p['number'] for p in pulls))
    else:
        branch = BRANCH
    return active, branch, ignored


def filter_additions(base, ignored):
    if not ignored:
        return True
    current = records_at(base)
    proposed = json.loads(Path(FILE).read_text(encoding='utf8'))
    keep = [w for w in proposed if w in current or not identifiers([w]) & ignored]
    if not all(w in keep for w in current):
        raise ValueError('Existing catalogue changed')
    if len(keep) == len(current):
        print('Only previously declined works remain. No PR needed.')
        return False
    if keep != proposed:
        Path(FILE).write_text(json.dumps(keep, ensure_ascii=False, indent=2)+'\n', encoding='utf8')
        env = {k: v for k, v in os.environ.items() if k != 'GH_TOKEN'}
        subprocess.run(['node', 'oss/build.mjs'], check=True, env=env)
        subprocess.run(['python3', '-B', 'oss/research/audit.py', '--offline'], check=True, env=env)
    return True


def publish():
    repo = os.environ['GITHUB_REPOSITORY']
    if repo != 'onerkoray/onerkoray' or os.environ['GITHUB_REF'] != 'refs/heads/codex/research-decline-335a4d1':
        raise ValueError('Unexpected repository or ref')
    base = git('rev-parse','HEAD')
    if git('ls-remote','origin','refs/heads/codex/research-decline-335a4d1').split()[0] != base:
        raise ValueError('Main moved. Run the audit again.')
    if git('diff','--name-only','HEAD') != FILE:
        raise ValueError('Expected only a catalogue change')
    pr, branch, ignored = route(history(repo))
    if not filter_additions(base, ignored):
        return
    ref = 'refs/heads/'+branch
    remote = git('ls-remote','origin',ref)
    tip = remote.split()[0] if remote else None
    if pr and (not pr['draft'] or pr['base']['ref'] != 'codex/research-decline-335a4d1' or
               pr['head']['sha'] != tip or pr['user']['login'] != 'github-actions[bot]' or
               MARK not in (pr['body'] or '')):
        raise ValueError('Existing PR is not an editable automation draft')
    parents = ['-p',base]
    if tip:
        git('fetch','--no-tags','origin',ref)
        if git('rev-parse','FETCH_HEAD') != tip:
            raise ValueError('Draft moved during audit')
        if git('merge-base',base,tip) != tip:
            check_branch(base,tip)
            parents += ['-p',tip]
    git('add','--',FILE)
    if not tip or git('diff','--cached','--name-only',tip,'--',FILE):
        commit = git('-c','user.name=github-actions[bot]','-c','user.email='+BOT,
                     'commit-tree',git('write-tree'),*parents,'-m',TITLE)
        git('push','origin',commit+':'+ref)
    if not pr:
        body = MARK + '\n\nReview the new DOIs, translations, versions and author credits in works.json. ' \
            'Only the Research directory is changed. No external registry is edited.\n\n' \
            'Audit: https://github.com/'+repo+'/actions/runs/'+os.environ['GITHUB_RUN_ID']
        subprocess.run(['gh','pr','create','--repo',repo,'--base','codex/research-decline-335a4d1','--head',branch,
                        '--draft','--title',TITLE,'--body',body],check=True)
    else:
        print('Draft already exists:',pr['number'])


if __name__ == '__main__':
    publish()
