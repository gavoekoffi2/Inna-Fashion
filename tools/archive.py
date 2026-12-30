"""Archive en flux, avec contrôle d'intégrité et extraction dans un nouveau dossier."""
import sys,sqlite3,zipfile,os,pathlib,re,hashlib,json
from pathlib import Path
action,folder,zipname=sys.argv[1:4]
root=Path(folder)
if action=='backup':
    db=sqlite3.connect(root/'atelier.sqlite')
    out=sqlite3.connect(root/'snapshot.tmp')
    db.backup(out)
    db.close()
    files={'atelier.sqlite':root/'snapshot.tmp'}
    for (js,) in out.execute('SELECT json FROM files'):
        obj=json.loads(js)
        for k in ('original','display','thumb','export','hero','mobile'):
            if k in obj: files['media/'+obj[k]]=root/'media'/obj[k]
    out.close()
    with zipfile.ZipFile(zipname,'x',allowZip64=True) as archive:
        hashes={}
        for name,path in files.items():
            with path.open('rb') as f: hashes[name]=hashlib.file_digest(f,'sha256').hexdigest()
            archive.write(path,name)
        archive.writestr('manifest.json',json.dumps(hashes))
    (root/'snapshot.tmp').unlink()
else:
    if root.exists():raise ValueError("Le dossier cible doit être nouveau.")
    with zipfile.ZipFile(zipname) as z:
        manifest=json.loads(z.read('manifest.json'))
        if 'atelier.sqlite' not in manifest: raise ValueError('Base absente')
        for name,expected in manifest.items():
            if name!='atelier.sqlite' and not re.fullmatch(r'media/[a-zA-Z0-9._-]+',name):raise ValueError('Chemin invalide')
            with z.open(name) as f:
                if hashlib.file_digest(f,'sha256').hexdigest()!=expected:raise ValueError('Archive altérée')
        root.mkdir(parents=True,mode=0o700)
        for name in manifest:z.extract(name,root)
    db=sqlite3.connect(root/'atelier.sqlite')
    if db.execute('PRAGMA integrity_check').fetchone()[0]!='ok':raise ValueError('Base endommagée')
    for (js,) in db.execute('SELECT json FROM files'):
        obj=json.loads(js)
        for k in ('original','display','thumb','export','hero','mobile'):
            if k in obj and 'media/'+obj[k] not in manifest: raise ValueError('Média manquant')
    current=int(db.execute("SELECT COALESCE((SELECT v FROM config WHERE k='used'),'0')").fetchone()[0])
    # En cas de restauration, neutraliser les liens et ne jamais réouvrir un passage consommé.
    db.execute("DELETE FROM config WHERE k='ticket'")
    db.execute("INSERT OR REPLACE INTO config VALUES ('used',?)",(str(max(current,int(sys.argv[4]))),))
    db.commit()
    db.close()
    print("Base et fichiers verifies :",len(manifest))

