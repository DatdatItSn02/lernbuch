#!/usr/bin/env python3
"""Tách gói Wortschatz V6 và Phrase của Lernweb thành dạng bộ nhập đọc được (docs/viec-de-en-dot-10.md mục 1).

File gốc là JSON một dòng, 19 MB: PHP không nạp cả file được trên máy chủ. Script chép từng bản ghi thành một dòng (JSONL),
không đổi nội dung bản ghi:

    <ra>/wortschatz/meta.json     schema_version, topics, domains, chapters, lessons, attribution, số bản ghi
    <ra>/wortschatz/senses.jsonl  mỗi dòng một sense của Lernweb_Wortschatz_Master_V6.json
    <ra>/wortschatz/forms.jsonl   mỗi dòng một bản ghi của course_forms.json
    <ra>/phrase/lernweb_de_en.json  chép nguyên

Dùng: python3 tools/lernweb/tach_wortschatz.py <Master.json> <course_forms.json> <lernweb_de_en.json> <thư mục raw_v7>
Chỉ in số đếm, không in nội dung (kho mã công khai).
"""
import json
import pathlib
import shutil
import sys


def main() -> int:
    if len(sys.argv) != 5:
        print(__doc__)
        return 2
    master, forms, phrase, ra = (pathlib.Path(p) for p in sys.argv[1:])
    m = json.loads(master.read_text(encoding='utf-8'))
    f = json.loads(forms.read_text(encoding='utf-8'))
    p = json.loads(phrase.read_text(encoding='utf-8'))
    if not isinstance(m.get('senses'), list) or not isinstance(f, list) or not isinstance(p.get('phrases'), list):
        print('File không đúng dạng: cần senses (Master), mảng (course_forms), phrases (Phrase).')
        return 1

    w = ra / 'wortschatz'
    w.mkdir(parents=True, exist_ok=True)
    (ra / 'phrase').mkdir(parents=True, exist_ok=True)
    dong = lambda x: json.dumps(x, ensure_ascii=False, separators=(',', ':')) + '\n'  # noqa: E731
    with (w / 'senses.jsonl').open('w', encoding='utf-8', newline='\n') as o:
        o.writelines(dong(s) for s in m['senses'])
    with (w / 'forms.jsonl').open('w', encoding='utf-8', newline='\n') as o:
        o.writelines(dong(x) for x in f)
    meta = {k: m.get(k) for k in ('schema_version', 'language', 'topics', 'domains', 'chapters', 'lessons', 'curriculum', 'attribution')}
    meta['counts'] = {'senses': len(m['senses']), 'lexemes': len(m.get('lexemes') or []), 'forms': len(f)}
    (w / 'meta.json').write_text(json.dumps(meta, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    shutil.copyfile(phrase, ra / 'phrase' / 'lernweb_de_en.json')

    print(f"senses {len(m['senses'])}, forms {len(f)}, topics {len(m.get('topics') or [])}, domains {len(m.get('domains') or [])}")
    print(f"phrases {len(p['phrases'])}, verbs {len(p.get('verbs') or [])}, prepositional_patterns {len(p.get('prepositional_patterns') or [])}")
    return 0


if __name__ == '__main__':
    sys.exit(main())
