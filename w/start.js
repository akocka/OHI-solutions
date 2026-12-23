/* Ready-made starting points. Texts are neutral examples for the visitor to rewrite. */
(function (G) {
  var o = function (x, y, s, rx, ry, ph) { return { on: 1, x: x, y: y, s: s, rx: rx || 0, ry: ry || 0, ph: ph ? 1 : 0 }; };
  G.OHIT = {
    interior: { n: 'Mobilă și interior', img: 'interior-1', nm: 'Atelierul tău', make: function () { return { p: 0, f: 0, r: 0, obj: 'canapea', s: [
      { t: 'hero', v: 'plin', c: 0, cx: 'acopera', d: { h: 'Casa în care vrei să stai', p: 'Mobilă pe măsură, desenată împreună cu tine.', b: 'Cere o ofertă', m: 'lib:interior-1' } },
      { t: 'fraza', v: 'mare', c: 0, cx: 'culoare', d: { h: 'Începem cu o cafea și o ruletă. Terminăm cu o cameră din care nu mai vrei să ieși.' } },
      { t: 'scena', v: 'stanga', c: 3, cx: 'cuvant', w: 'pe măsura ta', o: o(.68, .54, .82, 8, -42, 1), d: { l: [{ h: 'Lemn adevărat', p: 'Îl alegi cu mâna ta, din atelier.' }, { h: 'Piele care îmbătrânește frumos', p: 'Fiecare urmă devine a casei.' }, { h: 'Făcută la noi', p: 'De la schiță la montaj, aceiași oameni.' }] } },
      { t: 'galerie', v: 'banda', c: 1, cx: 'fereastra', d: { h: 'Camere terminate', l: [{ m: 'lib:interior-3', h: 'Living, velur albastru' }, { m: 'lib:interior-2', h: 'Colțul de citit' }, { m: 'lib:interior-1', h: 'Salon clasic' }, { m: 'lib:interior-4', h: 'Detaliu, piele și stofă' }] } },
      { t: 'poveste', v: 'peste', c: 2, cx: 'acopera', d: { h: 'Vii cu o idee. Pleci cu un desen.', p: 'Măsurăm, desenăm și îți arătăm camera înainte să tăiem prima scândură.', m: 'lib:interior-3' } },
      { t: 'servicii', v: 'lista', c: 0, cx: 'simplu', d: { h: 'Ce facem', l: [{ h: 'Canapele și fotolii', p: 'Forme, stofe și piele la alegere.' }, { h: 'Bucătării', p: 'Pe măsura peretelui și a obiceiurilor tale.' }, { h: 'Recondiționare', p: 'Piesa bunicii, încă o viață.' }] } },
      { t: 'contact', v: 'formular', c: 2, cx: 'simplu', d: { h: 'Hai la o cafea', tel: '07xx xxx xxx', mail: 'adresa@ta.ro', adr: 'Strada ta 1, orașul tău', ora: 'Luni–vineri, 9–17', b: 'Trimite' } },
      { t: 'subsol', v: 'mare', c: 1, d: { p: 'Orașul tău' } }] }; } },
    cafea: { n: 'Cafenea și restaurant', img: 'cafea-1', nm: 'Cafeneaua ta', make: function () { return { p: 1, f: 1, r: 0, obj: 'ceasca', s: [
      { t: 'hero', v: 'plin', c: 0, cx: 'fereastra', d: { h: 'Zece minute doar ale tale', p: 'Cafea făcută încet, pe strada ta.', b: 'Vezi meniul', m: 'lib:cafea-1' } },
      { t: 'poveste', v: 'stanga', c: 0, cx: 'zoom', o: o(.8, .3, .34, 28, 20), d: { h: 'Întâi o mirosi', p: 'Boabele se râșnesc când comanzi. Restul e apă bună și răbdare.', m: 'lib:cafea-2' } },
      { t: 'scena', v: 'dreapta', c: 3, cx: 'culoare', o: o(.29, .54, .8, 22, -30, 1), d: { l: [{ h: 'Espresso', p: 'Scurt, dens, fără grabă.' }, { h: 'Filtru', p: 'O cană mare pentru o conversație lungă.' }, { h: 'Și ceva dulce', p: 'Copt dimineața, gata până la prânz.' }] } },
      { t: 'servicii', v: 'lista', c: 1, cx: 'cuvant', w: 'încă una?', d: { h: 'Meniu', l: [{ h: 'Espresso', p: '00 lei' }, { h: 'Cappuccino', p: '00 lei' }, { h: 'Filtru', p: '00 lei' }, { h: 'Prăjitura zilei', p: '00 lei' }] } },
      { t: 'film', v: 'creste', c: 0, cx: 'acopera', d: { h: 'Te așteptăm la masa de la geam', m: 'lib:cafea-3' } },
      { t: 'contact', v: 'simplu', c: 2, cx: 'simplu', d: { h: 'Pe colț, sub copac', tel: '07xx xxx xxx', mail: 'adresa@ta.ro', adr: 'Strada ta 1, orașul tău', ora: 'Zilnic, 8–20' } },
      { t: 'subsol', v: 'mare', c: 2, d: { p: 'Orașul tău' } }] }; } },
    flori: { n: 'Flori, salon, frumusețe', img: 'flori-1', nm: 'Florăria ta', make: function () { return { p: 2, f: 2, r: 0, obj: 'flori', s: [
      { t: 'hero', v: 'plin', c: 0, cx: 'acopera', d: { h: 'Spune-o cu ceva viu', p: 'Buchete legate în ziua în care pleacă.', b: 'Comandă un buchet', m: 'lib:flori-1' } },
      { t: 'fraza', v: 'centru', c: 1, cx: 'culoare', d: { h: 'Unele zile au nevoie de o scuză. Altele doar de flori.' } },
      { t: 'scena', v: 'dreapta', c: 2, cx: 'acopera', o: o(.28, .53, .86, 10, 0, 1), d: { l: [{ h: 'Proaspete', p: 'Alese dimineața, nu cu o zi înainte.' }, { h: 'Legate de mână', p: 'Fiecare buchet se face pe loc.' }, { h: 'Ajung întregi', p: 'Cu apă, cu grijă și la ora stabilită.' }] } },
      { t: 'poveste', v: 'dreapta', c: 0, cx: 'cuvant', w: 'pentru ea, pentru tine', d: { h: 'Alese dimineața', p: 'Luăm doar ce arată bine azi. De aceea niciun buchet nu seamănă cu altul.', m: 'lib:flori-2' } },
      { t: 'produse', v: 'sir', c: 1, cx: 'fereastra', d: { h: 'Pentru azi', l: [{ m: 'lib:flori-3', h: 'Buchet mic', p: '000 lei' }, { m: 'lib:flori-2', h: 'Buchet de seară', p: '000 lei' }, { m: 'lib:flori-1', h: 'Vază cu flori', p: '000 lei' }] } },
      { t: 'poveste', v: 'peste', c: 2, cx: 'acopera', d: { h: 'Și pentru ziua cea mare', p: 'Nunți, botezuri, mese lungi în curte. Ne vedem și desenăm împreună.', m: 'lib:flori-3' } },
      { t: 'contact', v: 'formular', c: 0, cx: 'simplu', d: { h: 'Cui îi trimitem?', tel: '07xx xxx xxx', mail: 'adresa@ta.ro', adr: 'Strada ta 1, orașul tău', ora: 'Luni–sâmbătă, 9–19', b: 'Trimite comanda' } },
      { t: 'subsol', v: 'mare', c: 0, d: { p: 'Orașul tău' } }] }; } },
    auto: { n: 'Auto și service', img: 'auto-2', nm: 'Garajul tău', make: function () { return { p: 3, f: 3, r: 0, obj: 'masina', s: [
      { t: 'hero', v: 'plin', c: 0, cx: 'zoom', d: { h: 'Ca în prima zi', p: 'Detailing și polish, cu programare.', b: 'Programează mașina', m: 'lib:auto-1' } },
      { t: 'scena', v: 'stanga', c: 2, cx: 'culoare', o: o(.7, .55, .92, 8, -38, 1), d: { l: [{ h: 'Spălat de mână', p: 'Fără perii, fără zgârieturi noi.' }, { h: 'Polish', p: 'Scoatem urmele, nu lacul.' }, { h: 'Protecție', p: 'Apa alunecă, murdăria nu prinde.' }] } },
      { t: 'film', v: 'creste', c: 0, cx: 'acopera', d: { h: 'Lumina spune tot', m: 'lib:auto-2' } },
      { t: 'servicii', v: 'lista', c: 1, cx: 'cuvant', w: 'oglindă', d: { h: 'Pachete', l: [{ h: 'Exterior', p: 'de la 000 lei' }, { h: 'Interior', p: 'de la 000 lei' }, { h: 'Complet', p: 'de la 000 lei' }] } },
      { t: 'poveste', v: 'dreapta', c: 0, cx: 'acopera', d: { h: 'Lași cheia, noi facem restul', p: 'Îți trimitem poze în timpul lucrului și te sunăm când e gata.', m: 'lib:auto-3' } },
      { t: 'contact', v: 'formular', c: 3, cx: 'simplu', d: { h: 'Când vii?', tel: '07xx xxx xxx', mail: 'adresa@ta.ro', adr: 'Strada ta 1, orașul tău', ora: 'Luni–sâmbătă, 8–18', b: 'Cere programare' } },
      { t: 'subsol', v: 'mare', c: 0, d: { p: 'Orașul tău' } }] }; } },
    magazin: { n: 'Magazin și produse', img: 'pantofi-1', nm: 'Marca ta', make: function () { return { p: 4, f: 4, r: 0, obj: 'pantof', s: [
      { t: 'hero', v: 'plin', c: 0, cx: 'acopera', d: { h: 'Mergi mai departe', p: 'Ușori, moi, făcuți pentru toată ziua.', b: 'Vezi perechile', m: 'lib:pantofi-1' } },
      { t: 'scena', v: 'dreapta', c: 1, cx: 'cuvant', w: 'pas cu pas', o: o(.29, .55, .86, 14, 30, 1), d: { l: [{ h: 'Ușor', p: 'Uiți că îl porți.' }, { h: 'Respiră', p: 'Țesătură cu ochiuri, vara și iarna.' }, { h: 'Ține drumul', p: 'Talpa se îndoaie odată cu tine.' }] } },
      { t: 'produse', v: 'sir', c: 0, cx: 'culoare', d: { h: 'Alege perechea', l: [{ m: 'lib:pantofi-3', h: 'Albastru, talpă albă', p: '000 lei' }, { m: 'lib:pantofi-2', h: 'Albastru, pe verde', p: '000 lei' }, { m: 'lib:pantofi-1', h: 'Ediția portocalie', p: '000 lei' }] } },
      { t: 'fraza', v: 'mare', c: 2, cx: 'fereastra', d: { h: 'Nu alergi după nimeni. Doar îți place drumul.' } },
      { t: 'intrebari', v: 'lista', c: 1, cx: 'simplu', d: { h: 'Înainte să comanzi', l: [{ h: 'Cum aleg mărimea?', p: 'Răspunde scurt și clar.' }, { h: 'Cât durează livrarea?', p: 'Răspunde scurt și clar.' }, { h: 'Pot să-i returnez?', p: 'Răspunde scurt și clar.' }] } },
      { t: 'contact', v: 'simplu', c: 3, cx: 'simplu', d: { h: 'Ai o întrebare?', tel: '07xx xxx xxx', mail: 'adresa@ta.ro', adr: 'Livrăm în toată țara', ora: 'Luni–vineri, 9–17' } },
      { t: 'subsol', v: 'mare', c: 3, d: { p: 'Orașul tău' } }] }; } },
    gol: { n: 'De la zero', nm: 'Numele tău', make: function () { return { p: 5, f: 5, r: 0, obj: '', s: [{ t: 'hero', v: 'nume', c: 0, cx: 'simplu', d: { h: 'Spune într-o frază ce faci', p: 'Un rând despre pentru cine și unde.', b: 'Hai să vorbim', m: '' } }] }; } }
  };
})(window);
