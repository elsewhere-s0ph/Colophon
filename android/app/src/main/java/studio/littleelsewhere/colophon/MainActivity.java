package studio.littleelsewhere.colophon;

import android.content.Intent;
import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

  // Intent di avvio (apertura EPUB o condivisione a freddo), letto dal
  // plugin ShareReceiver al load() e poi azzerato.
  public static Intent launchIntent;

  @Override
  public void onCreate(Bundle savedInstanceState) {
    launchIntent = getIntent();
    registerPlugin(ShareReceiverPlugin.class);
    registerPlugin(SelfUpdatePlugin.class);
    registerPlugin(DownloadsPlugin.class);
    super.onCreate(savedInstanceState);
    handleUpdateIntent(getIntent());
  }

  @Override
  public void onNewIntent(Intent intent) {
    super.onNewIntent(intent);
    handleUpdateIntent(intent);
  }

  // La notifica di aggiornamento apre l'app con l'extra co_open_update:
  // il flag resta in SharedPreferences finché il JS non lo consuma.
  private void handleUpdateIntent(Intent i) {
    if (i != null && i.getBooleanExtra("co_open_update", false)) {
      getSharedPreferences("colophon_update", MODE_PRIVATE)
        .edit().putBoolean("open_update", true).apply();
    }
  }
}
