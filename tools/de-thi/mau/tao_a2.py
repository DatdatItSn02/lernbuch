"""Ví dụ: dựng file đề A2 (database/data/de-thi/goethe-a2-0N.json) từ nội dung viết gọn trong noi_dung_a2_vi_du.py.

    python3 tools/de-thi/mau/tao_a2.py [thư mục ra, mặc định /tmp/de-thi-thu]

Đề thật đã nằm trong database/data/de-thi; file này chỉ để làm mẫu khi viết bộ dựng cho cấp khác (docs/lo-trinh-de-thi.md mục 4).
Bộ dựng tự đánh số câu, ghép lời thoại, lựa chọn, kiểm câu chứng minh có trong bài và tổng điểm.
"""
import json,re,glob,subprocess,sys,collections,os
sys.path.insert(0,os.path.dirname(__file__)); import noi_dung_a2_vi_du as nd
D=nd.D; J="Ja"; N_="Nein"; G=(sys.argv[1] if len(sys.argv)>1 else '/tmp/de-thi-thu').rstrip('/')+'/'; os.makedirs(G,exist_ok=True)
def ds(loi): return [list(x) for x in loi]
def nghe(x,tu):
    lt,cau=[],[]
    for i,(q,a,sai,ev,loi) in enumerate(x,tu): lt+=[["Ansage",f"Nummer {i}."],*ds(loi)]; cau.append({"q":f"{i}. {q}","a":a,"sai":sai,"ev":ev})
    return lt,cau
abc=lambda x,tu:[{"q":f"{i}. {q}","a":a,"sai":s,"ev":e} for i,(q,a,s,e) in enumerate(x,tu)]
for n,d in D.items():
    P=[]
    def them(ma,kn,ten,diem,**k): P.append({"ma":ma,"ky_nang":kn,"ten":ten,"diem":diem,**k})
    them("l1","read","Lesen, Teil 1: Ein Zeitungsartikel",5,doan=["## "+d["l1"][0],*d["l1"][1]],cau=abc(d["l1"][2],1))
    t,h,dong,c=d["l2"]; them("l2","read","Lesen, Teil 2: Eine Tafel",5,doan=["## "+t,h,*dong],cau=abc(c,6))
    them("l3","read","Lesen, Teil 3: Eine E-Mail",5,doan=d["l3"][1],cau=abc(d["l3"][2],11))
    ad,ng=d["l4"]; chu="ABCDEF"; tat=[f"Anzeige {x}" for x in chu]+["Keine Anzeige passt."]
    cau=[]
    for i,(q,k) in enumerate(ng,16):
        a=f"Anzeige {k}" if k else tat[-1]; cau.append({"q":f"{i}. {q}","a":a,"sai":[x for x in tat if x!=a],"ev":ad[chu.index(k)][1] if k else None})
    them("l4","read","Lesen, Teil 4: Anzeigen",5,doan=[y for x,(a,b) in zip(chu,ad) for y in (f"## Anzeige {x}: {a}",b)],cau=cau)
    lt,c=nghe(d["h1"],1); them("h1","listen","Hören, Teil 1: Radio, Durchsagen, Telefon",5,loi_thoai=lt,cau=c)
    ten,hoi,loi,ngay,khac=d["h2"]; dap=[x[1] for x in ngay]+khac
    them("h2","listen",f"Hören, Teil 2: {ten}",5,loi_thoai=ds(loi),cau=[{"q":f"{i}. {hoi.replace('an welchem Tag','am '+w).replace('an welchem Abend','am '+w)}","a":a,"sai":[x for x in dap if x!=a],"ev":ev} for i,(w,a,ev) in enumerate(ngay,6)])
    lt,c=nghe(d["h3"],11); them("h3","listen","Hören, Teil 3: Kurze Gespräche",5,loi_thoai=lt,cau=c)
    them("h4","listen",f"Hören, Teil 4: {d['h4'][0]}",5,loi_thoai=ds(d["h4"][1]),cau=[{"q":f"{i}. {q}","a":J if r else N_,"sai":[N_ if r else J],"ev":e} for i,(q,r,e) in enumerate(d["h4"][2],16)])
    tc=lambda:[{"code":"task","name":"Aufgabenerfüllung","max":5,"desc":"Alle drei Punkte sind bearbeitet, die Anrede passt."},{"code":"language","name":"Sprache","max":5,"desc":"Wörter und Sätze passen zum Niveau A2 und sind verständlich."}]
    for ma,ten,st,duoi in (("s1","Schreiben, Teil 1: Eine SMS",20,"20 bis 30"),("s2","Schreiben, Teil 2: Eine E-Mail",30,"30 bis 40")):
        de,y,mau=d[ma]; them(ma,"write",ten,10,kieu="free",bang="G-A2-P"+ma[1],so_tu=st,de=f"{de}\n\nSchreiben Sie {duoi} Wörter und etwas zu jedem der drei Punkte.",y=y,tieu_chi=tc(),mau=mau)
    k,mau=d["p1"]; them("p1","speak","Sprechen, Teil 1: Fragen zur Person",4,giay=30,de="Stellen Sie zu jedem Wort eine Frage und antworten Sie selbst. In der Prüfung sprechen Sie mit einer anderen Person.",y=k,mau=mau)
    t,y,mau=d["p2"]; them("p2","speak","Sprechen, Teil 2: Von sich erzählen",8,giay=30,de=f"{t} Erzählen Sie etwas über sich. Die Wörter helfen Ihnen.",y=y,mau=mau)
    de,y,mau=d["p3"]; them("p3","speak","Sprechen, Teil 3: Zusammen planen",8,giay=30,de=f"{de}\n\nSprechen Sie: Machen Sie Vorschläge und finden Sie einen Termin.",y=y,mau=mau)
    for p in P:
        th=p.get('doan') or [x[1] for x in p.get('loi_thoai',[])]
        assert all(len(x)<=(2000 if 'doan' in p else 400) for x in th),(n,p['ma'],max(map(len,th)))
        for c in p.get('cau',[]):
            assert c['ev'] is None or any(c['ev'] in x for x in th),(n,p['ma'],c['q'],c['ev']); assert len({c['a'],*c['sai']})==1+len(c['sai'])
        for y in p.get('y',[]): assert len(y)<=200
    e={"ma":f"goethe-a2-0{n}","ten":f"Goethe-Format A2 · Übungstest {n}","cap":2,"phut":105,"chung_chi":"Format Goethe-Zertifikat A2","gioi_thieu":"Übungstest von Lernbuch mit eigenen Texten im Format der Prüfung Goethe-Zertifikat A2. Das ist keine offizielle Prüfung.","thang":{"raw_max":80,"scaled_max":100,"factor":1.25,"pass_points":60,"nhom":[{"ky_nang":["read","listen","write"],"dat":60},{"ky_nang":["speak"],"dat":60}]},"phan":P}
    assert sum(p['diem'] for p in P)==80
    json.dump(e,open(G+e['ma']+'.json','w'),ensure_ascii=False,indent=1); open(G+e['ma']+'.json','a').write('\n')
    Q={p['ma']:p for p in P}
    print(n,'h4',''.join(c['a'][0] for c in Q['h4']['cau']),'từ l1',len(' '.join(d['l1'][1]).split()),'l3',len(' '.join(d['l3'][1]).split()),'s1',len(d['s1'][2].split()),'s2',len(d['s2'][2].split()),'nói',[len(p['mau'].split()) for p in P[-3:]])
print('Đã ghi vào',G)
