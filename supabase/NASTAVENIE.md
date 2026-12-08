# Správca a obrázky receptov

1. V Supabase Dashboarde v **Authentication → Users** vytvorte alebo vyberte účet správcu. Poznačte si jeho User UID; heslo nezapisujte do projektu.
2. V súbore `admin-storage.sql` nahraďte nulové UUID v premennej `admin_id` týmto User UID.
3. V SQL Editore spustite upravený obsah `admin-storage.sql` ako celok. Existujúce recepty sa nezmažú. Skript zastaví vykonanie, ak nájde ďalšie pravidlá zápisu receptov alebo Storage; v takom prípade ich treba najprv skontrolovať, pretože by mohli obísť nové obmedzenia.
4. Nasaďte aktuálnu aplikáciu a prihláste sa e-mailom a heslom vytvoreného účtu. Hlavný obrázok aj fotografie jednotlivých krokov sa ukladajú do verejne čitateľného bucketu `recipe-images`; nahrávať ich môže iba správca. Podporované sú JPG, PNG a WebP do 5 MB na súbor.

Pre nový projekt najprv vytvorte tabuľku pomocou `schema.sql`. Staršia verzia aplikácie po zavedení pravidiel nedokáže ukladať hodnotenia ani správcovské zmeny; aktualizujte ju súčasne. Nahrané obrázky zostávajú v Storage aj po zmene alebo vymazaní receptu a prípadne ich môžete odstrániť ručne v Dashboarde.

Recepty a fotografie sú verejne čitateľné. Hodnotenia môžu naďalej meniť aj neprihlásení návštevníci; táto funkcia nebráni opakovaným hodnoteniam z rôznych prehliadačov.
