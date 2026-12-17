"""Open or extend a single draft. Never push to main or rewrite history."""
import json
import os
from pathlib import Path
import subprocess

BRANCH = 'codex/research-manual-draft-335a4d1'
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


def publish():
    repo = os.environ['GITHUB_REPOSITORY']
    if repo != 'onerkoray/onerkoray' or os.environ['GITHUB_REF'] != 'refs/heads/codex/research-manual-335a4d1':
        raise ValueError('Unexpected repository or ref')
    base = git('rev-parse','HEAD')
    if git('ls-remote','origin','refs/heads/codex/research-manual-335a4d1').split()[0] != base:
        raise ValueError('Main moved. Run the audit again.')
    if git('diff','--name-only','HEAD') != FILE:
        raise ValueError('Expected only a catalogue change')
    query = f'repos/{repo}/pulls?state=all&head=onerkoray:{BRANCH}&sort=created&direction=desc&per_page=1'
    history = json.loads(subprocess.check_output(['gh','api',query]))
    pr = history[0] if history else None
    ref = 'refs/heads/'+BRANCH
    remote = git('ls-remote','origin',ref)
    tip = remote.split()[0] if remote else None
    if pr and pr['state'] == 'closed':
        if not pr['merged_at']:
            raise ValueError('Draft closed without merging. Review before reusing the branch.')
        pr = None
    if pr and (not pr['draft'] or pr['base']['ref'] != 'codex/research-manual-335a4d1' or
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
        subprocess.run(['gh','pr','create','--repo',repo,'--base','codex/research-manual-335a4d1','--head',BRANCH,
                        '--draft','--title',TITLE,'--body',body],check=True)
    else:
        print('Draft already exists:',pr['number'])


if __name__ == '__main__':
    publish()
