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
    mapa: "pl. Partyzantów 1, Jelcz-Laskowice",                        // tekst wyszukiwania dla mapy Google
    // Formularz zapisów: klucz z web3forms.com (zgłoszenia przychodzą e-mailem na adres podany przy zakładaniu klucza).
    // Pusty = formularz otwiera program pocztowy jak dawniej.
    formularzKlucz: ""
  },

  // Aktualności z arkusza Google: Plik → Udostępnij → Opublikuj w internecie → arkusz z wpisami → CSV → wklej link tutaj.
  // Kolumny w 1. wierszu: data | kategoria | tytul | tresc   (data jako RRRR-MM-DD, kategoria: Rozgrywki albo Ogłoszenie).
  // Pusty = tylko wpisy z listy "aktualnosci" poniżej i wyniki z ligi.
  aktualnosciArkusz: "",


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
  // Galeria: pliki w img/galeria/ (NN.webp = duże, NN_m.webp = miniatura). Zdjęcia z Facebooka klubu.
  galeria: [
    { plik: "01", w: 640, h: 358, opis: "Drużyny przed meczem ligowym" },
    { plik: "02", w: 640, h: 346, opis: "Zawodnicy Victorii i goście przed meczem" },
    { plik: "03", w: 640, h: 480, opis: "Rozgrzewka na treningu" },
    { plik: "04", w: 640, h: 288, opis: "Ćwiczenia ogólnorozwojowe na treningu" },
    { plik: "05", w: 640, h: 360, opis: "Drużyny przed meczem" },
    { plik: "06", w: 640, h: 316, opis: "Zawodnicy przed meczem w hali" },
    { plik: "07", w: 640, h: 480, opis: "Zespoły przed spotkaniem" },
    { plik: "08", w: 640, h: 355, opis: "Drużyny ustawione przed meczem" },
    { plik: "09", w: 640, h: 360, opis: "Przygotowanie do meczu" },
    { plik: "10", w: 640, h: 480, opis: "Zawodnik Victorii przy stole na wyjeździe" },
    { plik: "11", w: 294, h: 640, opis: "Zawodnik w akcji" },
    { plik: "12", w: 640, h: 480, opis: "Trening przy stołach" },
    { plik: "13", w: 640, h: 360, opis: "Drużyny przed meczem domowym" },
    { plik: "14", w: 640, h: 276, opis: "Zespoły na sali przed spotkaniem" },
    { plik: "15", w: 640, h: 296, opis: "Drużyny po meczu" },
    { plik: "16", w: 640, h: 480, opis: "Młodzi zawodnicy na treningu" },
    { plik: "17", w: 480, h: 640, opis: "Zawodnicy na turnieju" },
    { plik: "18", w: 640, h: 480, opis: "Mecz w hali" },
    { plik: "19", w: 480, h: 640, opis: "Najmłodsza adeptka tenisa stołowego" }
  ],

  sponsorzy: [
    { nazwa: "Gmina Jelcz-Laskowice", logo: "", link: "" },
    { nazwa: "Twoja firma tutaj", logo: "", link: "" },
    { nazwa: "Twoja firma tutaj", logo: "", link: "" }
  ]
};
