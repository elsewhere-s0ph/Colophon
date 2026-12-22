// Colophon — js/epub/lookup.js
// La ricerca dei metadati online: Google Books e Open Library, con i due
// helper di supporto (URL https forzato e mappa lingue MARC → ISO) che usa
// solo questo modulo. Estratti tale e quale dall'inline di index.html
// nell'Ondata 5 della scissione del monolite: firme invariate, zero
// riscritture (search e applyHit restano nella shell perché incollano i
// risultati ai campi del pannello). Dipendenza: plain da ./book.js.
import { plain } from "./book.js";

  function imgUrl(u) { return (u || "").replace(/^http:/, "https:"); }
  var LANGS = { ita: "it", eng: "en", fre: "fr", fra: "fr", ger: "de", deu: "de", spa: "es", por: "pt", lat: "la" };

  async function fromGoogle(t, a) {
    var q = "intitle:" + t + (a ? " inauthor:" + a : "");
    var r = await fetch("https://www.googleapis.com/books/v1/volumes?maxResults=6&printType=books&q=" + encodeURIComponent(q));
    if (!r.ok) throw new Error("Google Books " + r.status);
    return ((await r.json()).items || []).map(function (it) {
      var v = it.volumeInfo || {}, l = v.imageLinks || {}, th = imgUrl(l.thumbnail || l.smallThumbnail);
      return { title: v.title, authors: v.authors || [], publisher: v.publisher, language: v.language,
        date: v.publishedDate, tags: v.categories || [], desc: plain(v.description),
        thumb: th, cover: th && th.replace("zoom=1", "zoom=2") };
    });
  }

  async function fromOpenLibrary(t, a) {
    var u = "https://openlibrary.org/search.json?limit=6&fields=title,author_name,publisher,first_publish_year,language,subject,cover_i&title=" +
      encodeURIComponent(t) + (a ? "&author=" + encodeURIComponent(a) : "");
    var r = await fetch(u);
    if (!r.ok) throw new Error("Open Library " + r.status);
    return ((await r.json()).docs || []).map(function (d) {
      var c = d.cover_i ? "https://covers.openlibrary.org/b/id/" + d.cover_i : "";
      return { title: d.title, authors: d.author_name || [], publisher: (d.publisher || [])[0],
        language: LANGS[(d.language || [])[0]] || "", date: d.first_publish_year ? String(d.first_publish_year) : "",
        tags: (d.subject || []).slice(0, 5), desc: "", thumb: c && c + "-S.jpg", cover: c && c + "-L.jpg" };
    });
  }

export { fromGoogle, fromOpenLibrary };
