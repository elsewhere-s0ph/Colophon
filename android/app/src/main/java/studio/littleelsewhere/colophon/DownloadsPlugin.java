package studio.littleelsewhere.colophon;

import android.content.ContentResolver;
import android.content.ContentValues;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.provider.MediaStore;
import android.util.Base64;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;

// Plugin "Downloads": salva in Download i file che l'app produce (EPUB, DOCX,
// backup JSON). Su Android 10+ usa MediaStore (nessun permesso richiesto: i
// file inseriti da una app in Downloads tramite MediaStore le appartengono).
// Su Android 9 e precedenti scrive nella cartella esterna riservata all'app.
@CapacitorPlugin(name = "Downloads")
public class DownloadsPlugin extends Plugin {

  private static String mimeOf(String name) {
    String n = name.toLowerCase();
    if (n.endsWith(".json")) return "application/json";
    if (n.endsWith(".epub")) return "application/epub+zip";
    if (n.endsWith(".mobi")) return "application/x-mobipocket-ebook";
    if (n.endsWith(".azw3") || n.endsWith(".azw")) return "application/vnd.amazon.ebook";
    if (n.endsWith(".pdf")) return "application/pdf";
    if (n.endsWith(".png")) return "image/png";
    if (n.endsWith(".jpg") || n.endsWith(".jpeg")) return "image/jpeg";
    if (n.endsWith(".svg")) return "image/svg+xml";
    if (n.endsWith(".txt") || n.endsWith(".md")) return "text/plain";
    if (n.endsWith(".html") || n.endsWith(".xhtml")) return "text/html";
    if (n.endsWith(".docx")) return "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
    if (n.endsWith(".zip")) return "application/zip";
    return "application/octet-stream";
  }

  @PluginMethod
  public void save(PluginCall call) {
    String name = call.getString("filename", "");
    String data = call.getString("data", "");
    if (name == null || name.trim().isEmpty()) { call.reject("nome file mancante"); return; }
    if (data == null || data.isEmpty()) { call.reject("contenuto mancante"); return; }
    name = name.replaceAll("[^A-Za-z0-9._ ()\\-]", "_");
    byte[] bytes;
    try { bytes = Base64.decode(data, Base64.DEFAULT); }
    catch (Exception e) { call.reject("contenuto non valido (base64): " + e.getMessage()); return; }
    try {
      if (Build.VERSION.SDK_INT >= 29) {
        ContentResolver cr = getContext().getContentResolver();
        ContentValues cv = new ContentValues();
        cv.put(MediaStore.MediaColumns.DISPLAY_NAME, name);
        cv.put(MediaStore.MediaColumns.MIME_TYPE, mimeOf(name));
        cv.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS + "/Colophon/");
        cv.put(MediaStore.MediaColumns.IS_PENDING, 1);
        Uri uri = cr.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, cv);
        if (uri == null) { call.reject("MediaStore ha rifiutato il file"); return; }
        OutputStream os = cr.openOutputStream(uri);
        if (os == null) { call.reject("impossibile aprire il flusso di scrittura"); return; }
        os.write(bytes);
        os.flush();
        os.close();
        cv.clear();
        cv.put(MediaStore.MediaColumns.IS_PENDING, 0);
        cr.update(uri, cv, null, null);
        JSObject r = new JSObject();
        r.put("uri", uri.toString());
        r.put("path", "Download/Colophon/" + name);
        call.resolve(r);
      } else {
        File dir = getContext().getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS);
        if (dir == null) { call.reject("storage esterno non disponibile"); return; }
        if (!dir.exists()) dir.mkdirs();
        File f = new File(dir, name);
        FileOutputStream fo = new FileOutputStream(f);
        fo.write(bytes);
        fo.flush();
        fo.close();
        JSObject r = new JSObject();
        r.put("uri", Uri.fromFile(f).toString());
        r.put("path", f.getAbsolutePath());
        call.resolve(r);
      }
    } catch (Exception e) {
      call.reject("salvataggio non riuscito: " + e.getMessage());
    }
  }
}
