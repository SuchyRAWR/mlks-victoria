#!/usr/bin/env python3
"""Pobiera dane MLKS Victoria z serwisu ligowego DOZTS i zapisuje je do strona/liga.js.

Uruchom w folderze strony:  python3 aktualizuj_lige.py
Na GitHubie uruchamia się samo (.github/workflows/liga.yml).
Tylko biblioteka standardowa. Robi ok. 7 zapytań + 1 na zawodnika, z przerwą 1 s, żeby nie obciążać serwisu ligi.
Strona ligi nie pozwala na pobieranie z przeglądarki (brak CORS), dlatego dane trafiają do pliku.
"""
import hashlib, html, json, re, sys, time, urllib.request
from datetime import datetime
from zoneinfo import ZoneInfo
from html.parser import HTMLParser
from pathlib import Path

BASE = "https://liga.dozts.pl/index.php"
CLUB_ID = 44
OUT = Path(__file__).with_name("liga.js")
ICS = Path(__file__).with_name("kalendarz.ics")
ADRES = "pl. Partyzantów 1, 55-220 Jelcz-Laskowice"


def fetch(action, id_):
    req = urllib.request.Request(f"{BASE}?action={action}&id={id_}", headers={"User-Agent": "Mozilla/5.0 (strona klubu MLKS Victoria)"})
    for proba in range(3):  # serwis ligi czasem chwilowo nie odpowiada
        try:
            with urllib.request.urlopen(req, timeout=30) as r:
                body = r.read().decode("utf-8", "replace")
            break
        except OSError:  # URLError i TimeoutError dziedziczą po OSError
            if proba == 2:
                raise
            time.sleep(60 * (proba + 1))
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


PERSON = re.compile(r"((?:[A-ZĄĆĘŁŃÓŚŹŻ][A-ZĄĆĘŁŃÓŚŹŻ-]+\s+)+)([A-ZĄĆĘŁŃÓŚŹŻ][a-ząćęłńóśźż]+(?:-[A-ZĄĆĘŁŃÓŚŹŻ][a-ząćęłńóśźż]+)?)")


def persons(cell):  # „PIESZCZYŃSKI Bartosz ADAMOWSKI Jerzy” → ["Bartosz Pieszczyński", "Jerzy Adamowski"]
    return [title_case(m.group(1) + m.group(2)) for m in PERSON.finditer(cell)]


def player_bouts(page, raw):
    """Pojedynki ze strony zawodnika, widziane od strony Victorii: (mecz, data, liga, nr, nasi, rywale, wynik, sety)."""
    out, match, date, liga = [], None, "", ""
    for t in tables(page):
        for r in t["rows"]:
            c = [x[0] for x in r]
            if len(c) == 1:
                d = re.findall(r"\d{4}-\d{2}-\d{2}", c[0])
                match, date, liga = link_id(r[0][1], "match"), (d[-1] if d else ""), c[0].split(" |")[0]
                continue
            i = next((k for k in range(len(c) - 1, 2, -1) if re.match(r"^\d:\d\b", c[k])), None)
            if i is None or match is None or (raw not in c[i - 3] and raw not in c[i - 1]):
                continue
            mine_left = raw in c[i - 3]
            us, them = (c[i - 3], c[i - 1]) if mine_left else (c[i - 1], c[i - 3])
            a, b = c[i][:3].split(":")
            sets = re.findall(r"(\d+):(\d+)", c[i][3:])
            sets = ", ".join(f"{x}:{y}" if mine_left else f"{y}:{x}" for x, y in sets)
            out.append((match, date, liga, int(c[0]) if c[0].isdigit() else 0, persons(us), persons(them),
                        f"{a}:{b}" if mine_left else f"{b}:{a}", sets))
    return out


def player_stats(page, raw):
    """Bilans zawodnika w bieżącym sezonie z jego strony: gry pojedyncze, debel, sety, forma (5 ostatnich singli)."""
    st = {"s": [0, 0], "d": [0, 0], "sety": [0, 0], "forma": "", "mies": {}}
    month = None
    for t in tables(page):
        for r in t["rows"]:
            c = [x[0] for x in r]
            if len(c) == 1:  # nagłówek meczu: „7WR | Runda … | 2026-10-24 10:00 ⇨ 2026-10-31 10:00 …” — ostatnia data to termin rozegrania
                d = re.findall(r"\d{4}-\d{2}-\d{2}", c[0])
                month = d[-1][:7] if d else month
                continue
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
            if month:  # [single W, single P, debel W, debel P] w miesiącu
                m = st["mies"].setdefault(month, [0, 0, 0, 0])
                m[(0 if kind == "s" else 2) + (0 if mine > theirs else 1)] += 1
            st["sety"][0] += mine
            st["sety"][1] += theirs
            if kind == "s":
                st["forma"] = (st["forma"] + ("W" if mine > theirs else "P"))[-5:]
    return st


def ics_text(s):
    return s.replace("\\", "\\\\").replace(";", "\\;").replace(",", "\\,").replace("\n", "\\n")


def calendar(teams):
    """Wszystkie mecze drużyn Victorii jako kalendarz do subskrypcji (iPhone, Google, Outlook)."""
    ev = []
    for t in teams:
        for m in t["mecze"]:
            d = re.findall(r"(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2})", m["termin"])
            if not d:
                continue
            y, mo, da, hh, mi = d[-1]
            home = "Victoria" in m["dom"]
            title = f"🏓 {m['dom']} – {m['gosc']}" + (f" ({m['wynik']})" if m["wynik"] else "")
            uid = hashlib.sha1(f"{t['id']}|{m['kolejka']}|{m['dom']}|{m['gosc']}".encode()).hexdigest()[:16]
            ev += ["BEGIN:VEVENT", f"UID:{uid}@mlks-victoria", f"DTSTAMP:{y}{mo}{da}T000000Z",
                   f"DTSTART;TZID=Europe/Warsaw:{y}{mo}{da}T{hh}{mi}00", "DURATION:PT3H",
                   f"SUMMARY:{ics_text(title)}",
                   f"LOCATION:{ics_text(ADRES if home else 'Mecz wyjazdowy: ' + m['dom'])}",
                   f"DESCRIPTION:{ics_text(t['liga'] + ', kolejka ' + m['kolejka'] + '. Dane: liga.dozts.pl')}",
                   "END:VEVENT"]
    lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//MLKS Victoria//Terminarz//PL", "CALSCALE:GREGORIAN",
             "X-WR-CALNAME:MLKS Victoria — mecze", "X-WR-TIMEZONE:Europe/Warsaw", "REFRESH-INTERVAL;VALUE=DURATION:PT6H",
             "BEGIN:VTIMEZONE", "TZID:Europe/Warsaw",
             "BEGIN:STANDARD", "DTSTART:19701025T030000", "RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU", "TZOFFSETFROM:+0200", "TZOFFSETTO:+0100", "END:STANDARD",
             "BEGIN:DAYLIGHT", "DTSTART:19700329T020000", "RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU", "TZOFFSETFROM:+0100", "TZOFFSETTO:+0200", "END:DAYLIGHT",
             "END:VTIMEZONE", *ev, "END:VCALENDAR"]
    return "".join(fold(l) + "\r\n" for l in lines)


def fold(line):  # RFC 5545: linie najwyżej 75 bajtów, kontynuacja od spacji
    out, cur = [], ""
    for ch in line:
        if len((cur + ch).encode()) > (75 if not out else 74):
            out.append(cur); cur = ""
        cur += ch
    return "\r\n ".join(out + [cur])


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
            t["mecze"].append({"termin": r[3][0], "kolejka": r[2][0], "dom": home.strip(), "gosc": away.strip(), "wynik": r[5][0] or None, "id": link_id(r[5][1], "match")})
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

    relacje = {}  # mecz → pojedynki z udziałem Victorii (każdy pojedynek ma naszego zawodnika, więc lista jest pełna)
    for p in players:  # w których drużynach gra zawodnik
        p["druzyny"] = [t["nazwa"] for t in teams if p["imie"] in t["sklad"]]
        raw = p.pop("raw")
        page = fetch("player", p["id"]) if p["id"] else ""
        p["staty"] = player_stats(page, raw) if page else None
        for m, d, liga, nr, us, them, w, s in (player_bouts(page, raw) if page else []):
            relacje.setdefault(str(m), {"data": d, "liga": liga, "poj": {}})["poj"][nr] = {"nr": nr, "nasi": us, "rywale": them, "wynik": w, "sety": s}
    for r in relacje.values():
        r["poj"] = [r["poj"][k] for k in sorted(r["poj"])]
    print(f"Relacje: {len(relacje)} meczów, {sum(len(r['poj']) for r in relacje.values())} pojedynków", file=sys.stderr)
    print(f"Statystyki: {sum(1 for p in players if p['staty'] and sum(p['staty']['s'] + p['staty']['d']))} zawodników z pojedynkami", file=sys.stderr)

    data = {
        "aktualizacja": datetime.now(ZoneInfo("Europe/Warsaw")).strftime("%Y-%m-%d %H:%M"),
        "zrodlo": f"{BASE}?action=club&id={CLUB_ID}",
        "klub": {k: field(club, label) for k, label in [("email", "Adres e-mail:"), ("telefon", "Numer telefonu komórkowego:"), ("osoba", "Osoba kontaktowa:")]},
        "druzyny": teams,
        "zawodnicy": players,
        "relacje": relacje,
    }
    assert teams and players, "Nie znaleziono drużyn lub zawodników — zmienił się układ strony ligi?"
    cal = calendar(teams)
    assert cal.count("BEGIN:VEVENT") > 0
    if not ICS.exists() or ICS.read_bytes() != cal.encode("utf-8"):
        ICS.write_bytes(cal.encode("utf-8"))
        print(f"Zapisano {ICS} ({cal.count('BEGIN:VEVENT')} meczów)", file=sys.stderr)
    old = OUT.read_text(encoding="utf-8") if OUT.exists() else ""
    m = re.search(r"window\.LIGA = (.*);\s*$", old, re.S)
    if m and {**json.loads(m.group(1)), "aktualizacja": None} == {**data, "aktualizacja": None}:
        print("Bez zmian w danych ligi — plik zostaje.", file=sys.stderr)
        return
    OUT.write_text("/* Wygenerowane przez aktualizuj_lige.py — nie edytuj ręcznie. */\nwindow.LIGA = " + json.dumps(data, ensure_ascii=False, indent=1) + ";\n", encoding="utf-8")
    print(f"Zapisano {OUT} ({len(players)} zawodników, {len(teams)} drużyn)", file=sys.stderr)


if __name__ == "__main__":
    main()
