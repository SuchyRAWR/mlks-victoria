#!/usr/bin/env python3
"""Pobiera dane MLKS Victoria z serwisu ligowego DOZTS i zapisuje je do strona/liga.js.

Uruchom w folderze strony:  python3 aktualizuj_lige.py
Na GitHubie uruchamia się samo (.github/workflows/liga.yml).
Tylko biblioteka standardowa. Robi ok. 7 zapytań + 1 na zawodnika, z przerwą 1 s, żeby nie obciążać serwisu ligi.
Strona ligi nie pozwala na pobieranie z przeglądarki (brak CORS), dlatego dane trafiają do pliku.
"""
import html, json, re, sys, time, urllib.request
from datetime import datetime
from zoneinfo import ZoneInfo
from html.parser import HTMLParser
from pathlib import Path

BASE = "https://liga.dozts.pl/index.php"
CLUB_ID = 44
OUT = Path(__file__).with_name("liga.js")


def fetch(action, id_):
    req = urllib.request.Request(f"{BASE}?action={action}&id={id_}", headers={"User-Agent": "Mozilla/5.0 (strona klubu MLKS Victoria)"})
    with urllib.request.urlopen(req, timeout=30) as r:
        body = r.read().decode("utf-8", "replace")
    time.sleep(1)
    return body


class Tables(HTMLParser):
    """Zbiera tabele jako listy wierszy; komórka = (tekst, [linki])."""
    def __init__(self):
        super().__init__()
        self.tables, self.stack, self.cell, self.caption = [], [], None, None

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == "table":
            self.stack.append({"caption": "", "rows": []})
        elif not self.stack:
            return
        elif tag == "caption":
            self.caption = ""
        elif tag == "tr":
            self.stack[-1]["rows"].append([])
        elif tag in ("td", "th"):
            self.cell = ["", []]
        elif tag == "a" and self.cell is not None and a.get("href"):
            self.cell[1].append(html.unescape(a["href"]))
        elif tag == "br" and self.cell is not None:
            self.cell[0] += " "

    def handle_endtag(self, tag):
        if tag == "table" and self.stack:
            self.tables.append(self.stack.pop())
        elif tag == "caption" and self.caption is not None and self.stack:
            self.stack[-1]["caption"] = clean(self.caption or "")
            self.caption = None
        elif tag in ("td", "th") and self.cell is not None and self.stack and self.stack[-1]["rows"]:
            self.stack[-1]["rows"][-1].append((clean(self.cell[0]), self.cell[1]))
            self.cell = None

    def handle_data(self, data):
        if self.cell is not None:
            self.cell[0] += data
        elif self.caption is not None:
            self.caption += data


def clean(s):
    return re.sub(r"\s+", " ", s.replace("\U0001f3d3", "")).strip()


def tables(page):
    p = Tables()
    p.feed(page)
    return p.tables


def find(tabs, caption):
    return next((t for t in tabs if t["caption"].startswith(caption)), None)


def link_id(links, action):
    for l in links:
        m = re.search(rf"action={action}&id=(\d+)", l)
        if m:
            return int(m.group(1))
    return None


def title_case(name):  # „ADAMOWSKI Jerzy” → „Jerzy Adamowski”
    parts = name.split()
    surname = [p for p in parts if p.isupper() and len(p) > 1]
    first = [p for p in parts if p not in surname]
    sur = " ".join("-".join(w.capitalize() for w in p.split("-")) for p in surname)
    return " ".join(first + [sur]).strip()


def field(page, label):
    m = re.search(re.escape(label) + r"\s*</[^>]+>\s*(?:<[^>]+>\s*)*([^<]+)", page)
    return clean(html.unescape(m.group(1))) if m else ""


SURNAME = re.compile(r"\b[A-ZĄĆĘŁŃÓŚŹŻ][A-ZĄĆĘŁŃÓŚŹŻ-]+\b")


def player_stats(page, raw):
    """Bilans zawodnika w bieżącym sezonie z jego strony: gry pojedyncze, debel, sety, forma (5 ostatnich singli)."""
    st = {"s": [0, 0], "d": [0, 0], "sety": [0, 0], "forma": ""}
    for t in tables(page):
        for r in t["rows"]:
            c = [x[0] for x in r]
            i = next((k for k in range(len(c) - 1, 2, -1) if re.match(r"^\d:\d\b", c[k])), None)
            if i is None:
                continue
            left, right = c[i - 3], c[i - 1]
            if raw not in left and raw not in right:
                continue
            a, b = map(int, c[i][:3].split(":"))
            mine, theirs = (a, b) if raw in left else (b, a)
            kind = "d" if len(SURNAME.findall(left if raw in left else right)) > 1 else "s"
            st[kind][0 if mine > theirs else 1] += 1
            st["sety"][0] += mine
            st["sety"][1] += theirs
            if kind == "s":
                st["forma"] = (st["forma"] + ("W" if mine > theirs else "P"))[-5:]
    return st


def main():
    club = fetch("club", CLUB_ID)
    ctabs = tables(club)
    players = []
    pt = find(ctabs, "Zawodnicy zrzeszeni")
    for row in (pt["rows"][1:] if pt else []):
        if len(row) >= 4 and row[1][0]:
            players.append({"imie": title_case(row[1][0]), "raw": row[1][0], "plec": row[3][0], "id": link_id(row[1][1], "player")})
    teams = []
    tt = find(ctabs, "Drużyny biorące udział")
    for row in (tt["rows"][1:] if tt else []):
        if len(row) >= 2 and link_id(row[1][1], "team"):
            teams.append({"nazwa": row[1][0], "id": link_id(row[1][1], "team")})

    for t in teams:
        page = tables(fetch("team", t["id"]))
        mt, sq = find(page, "Mecze drużyny"), find(page, "Obecny skład")
        t["sklad"] = [title_case(r[1][0]) for r in (sq["rows"][1:] if sq else []) if len(r) > 1]
        t["mecze"], phase = [], None
        for r in (mt["rows"][1:] if mt else []):
            if len(r) < 6:
                continue
            phase = phase or link_id(r[1][1], "phase")
            home, _, away = r[4][0].partition(" - ")
            t["mecze"].append({"termin": r[3][0], "kolejka": r[2][0], "dom": home.strip(), "gosc": away.strip(), "wynik": r[5][0] or None})
        t["tabela"], t["liga"] = [], ""
        if phase:
            raw = fetch("phase", phase)
            m = re.search(r'id="header_1">\s*([^<]+)<', raw)
            t["liga"] = clean(html.unescape(m.group(1))) if m else ""
            tab = find(tables(raw), "Aktualna tabela")
            for r in (tab["rows"][1:] if tab else []):
                c = [x[0] for x in r]
                if len(c) >= 10 and c[1]:
                    t["tabela"].append({"miejsce": c[0], "druzyna": c[1], "m": c[2], "pkt": c[3], "w": c[4], "r": c[5], "p": c[6], "gry": c[7], "sety": c[9]})
        print(f"{t['nazwa']}: {t['liga'] or '?'}, {len(t['tabela'])} drużyn w tabeli, {len(t['mecze'])} meczów", file=sys.stderr)

    for p in players:  # w których drużynach gra zawodnik
        p["druzyny"] = [t["nazwa"] for t in teams if p["imie"] in t["sklad"]]
        p["staty"] = player_stats(fetch("player", p["id"]), p.pop("raw")) if p["id"] else None
    print(f"Statystyki: {sum(1 for p in players if p['staty'] and sum(p['staty']['s'] + p['staty']['d']))} zawodników z pojedynkami", file=sys.stderr)

    data = {
        "aktualizacja": datetime.now(ZoneInfo("Europe/Warsaw")).strftime("%Y-%m-%d %H:%M"),
        "zrodlo": f"{BASE}?action=club&id={CLUB_ID}",
        "klub": {k: field(club, label) for k, label in [("email", "Adres e-mail:"), ("telefon", "Numer telefonu komórkowego:"), ("osoba", "Osoba kontaktowa:")]},
        "druzyny": teams,
        "zawodnicy": players,
    }
    assert teams and players, "Nie znaleziono drużyn lub zawodników — zmienił się układ strony ligi?"
    old = OUT.read_text(encoding="utf-8") if OUT.exists() else ""
    m = re.search(r"window\.LIGA = (.*);\s*$", old, re.S)
    if m and {**json.loads(m.group(1)), "aktualizacja": None} == {**data, "aktualizacja": None}:
        print("Bez zmian w danych ligi — plik zostaje.", file=sys.stderr)
        return
    OUT.write_text("/* Wygenerowane przez aktualizuj_lige.py — nie edytuj ręcznie. */\nwindow.LIGA = " + json.dumps(data, ensure_ascii=False, indent=1) + ";\n", encoding="utf-8")
    print(f"Zapisano {OUT} ({len(players)} zawodników, {len(teams)} drużyn)", file=sys.stderr)


if __name__ == "__main__":
    main()
