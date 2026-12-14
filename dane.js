/* =====================================================================
   TREŚCI STRONY MLKS VICTORIA — edytuj tylko ten plik.
   - Nowa aktualność: skopiuj jeden blok { ... } w "aktualnosci" i wklej NA GÓRĘ listy.
   - kategoria: "Rozgrywki" albo "Ogłoszenie" (od tego zależy filtr i kolor).
   - Wpisy oznaczone [UZUPEŁNIJ] / "przykład" to miejsca na prawdziwe dane.
   ===================================================================== */
window.DANE = {
  kontakt: {
    email: "victoria.jelcz.laskowice@op.pl",        // z serwisu ligowego DOZTS
    telefon: "501 437 928",                         // Jerzy Dębski (osoba kontaktowa w DOZTS)
    adres: "pl. Partyzantów 1, 55-220 Jelcz-Laskowice",
    facebook: "https://www.facebook.com/profile.php?id=61586157008576",
    mapa: "pl. Partyzantów 1, Jelcz-Laskowice"                         // tekst wyszukiwania dla mapy Google
  },

  treningi: [
    { grupa: "Dzieci", dni: "Poniedziałki i środy", godz: "17:00 – 18:00", opis: "Nauka od podstaw, zabawa i koordynacja." },
    { grupa: "Młodzież", dni: "[UZUPEŁNIJ]", godz: "[UZUPEŁNIJ]", opis: "Technika, taktyka, przygotowanie do turniejów." },
    { grupa: "Dorośli", dni: "[UZUPEŁNIJ]", godz: "[UZUPEŁNIJ]", opis: "Gra rekreacyjna i ligowa." }
  ],

  aktualnosci: [
    {
      data: "2026-12-10", kategoria: "Ogłoszenie",
      tytul: "Ruszyły zapisy na treningi dla dzieci!",
      tresc: "Zapraszamy dzieci na treningi tenisa stołowego w poniedziałki i środy w godz. 17:00–18:00. Uczymy od podstaw: refleks, koncentracja, koordynacja i fair play — w przyjaznej atmosferze, pod okiem doświadczonego trenera. Zagraj z pasją!"
    },
    {
      data: "2026-11-20", kategoria: "Ogłoszenie",
      tytul: "Witamy na nowej stronie klubu",
      tresc: "MLKS Victoria Jelcz-Laskowice ma nową stronę! Aktualności z rozgrywek i ogłoszenia będziemy publikować tutaj oraz na naszym Facebooku."
    }
  ],

  // Zawodnicy i tabele ligowe pobierają się z ligi: uruchom „python3 aktualizuj_lige.py” (tworzy liga.js).
  // Tu dopisz osoby spoza listy ligowej, np. trenerów i zarząd. zdjecie: opcjonalnie "img/nazwa.jpg"
  czlonkowie: [
    // { imie: "Imię Nazwisko", rola: "Trener", opis: "Prowadzi treningi dzieci" },
  ],

  // Sponsorzy: logo opcjonalnie "img/sponsor.png", link opcjonalnie
  sponsorzy: [
    { nazwa: "Gmina Jelcz-Laskowice", logo: "", link: "" },
    { nazwa: "Twoja firma tutaj", logo: "", link: "" },
    { nazwa: "Twoja firma tutaj", logo: "", link: "" }
  ]
};
