package br.com.ultrassomlaranjeiras.agenda;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.ActivityNotFoundException;
import android.content.DialogInterface;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.webkit.JsResult;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

/**
 * Tela única do app.
 *
 * O app é uma "casca" Android: ele abre o front-end React (assets/www/index.html)
 * dentro de um WebView. Os exames ficam salvos no armazenamento do próprio WebView
 * (localStorage), dentro da pasta privada do app no celular.
 */
public class MainActivity extends Activity {

    private WebView webView;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        // Barra de status na cor da clínica (#6E2E07)
        getWindow().setStatusBarColor(Color.parseColor("#6E2E07"));

        webView = new WebView(this);
        webView.setBackgroundColor(Color.WHITE); // branco, igual à tela de abertura
        setContentView(webView);

        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);   // o React precisa de JavaScript
        settings.setDomStorageEnabled(true);   // habilita o localStorage (onde ficam os exames)
        settings.setAllowFileAccess(true);     // permite abrir o index.html de dentro do app
        settings.setTextZoom(100);             // ignora o tamanho de fonte do sistema para não quebrar o layout

        // Links: telefone abre o discador; outros links abrem fora do app
        webView.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, String url) {
                if (url.startsWith("file:")) {
                    return false; // páginas do próprio app
                }
                try {
                    Intent intent = url.startsWith("tel:")
                            ? new Intent(Intent.ACTION_DIAL, Uri.parse(url))
                            : new Intent(Intent.ACTION_VIEW, Uri.parse(url));
                    startActivity(intent);
                } catch (ActivityNotFoundException ignored) {
                    // nenhum app no celular sabe abrir esse link
                }
                return true;
            }
        });

        // window.confirm("Excluir o exame...?") vira uma caixa de diálogo do Android
        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onJsConfirm(WebView view, String url, String message, final JsResult result) {
                new AlertDialog.Builder(MainActivity.this)
                        .setMessage(message)
                        .setPositiveButton("Confirmar", new DialogInterface.OnClickListener() {
                            @Override
                            public void onClick(DialogInterface dialog, int which) {
                                result.confirm();
                            }
                        })
                        .setNegativeButton("Cancelar", new DialogInterface.OnClickListener() {
                            @Override
                            public void onClick(DialogInterface dialog, int which) {
                                result.cancel();
                            }
                        })
                        .setOnCancelListener(new DialogInterface.OnCancelListener() {
                            @Override
                            public void onCancel(DialogInterface dialog) {
                                result.cancel();
                            }
                        })
                        .show();
                return true;
            }

            @Override
            public boolean onJsAlert(WebView view, String url, String message, final JsResult result) {
                new AlertDialog.Builder(MainActivity.this)
                        .setMessage(message)
                        .setPositiveButton("OK", new DialogInterface.OnClickListener() {
                            @Override
                            public void onClick(DialogInterface dialog, int which) {
                                result.confirm();
                            }
                        })
                        .setOnCancelListener(new DialogInterface.OnCancelListener() {
                            @Override
                            public void onCancel(DialogInterface dialog) {
                                result.confirm();
                            }
                        })
                        .show();
                return true;
            }
        });

        if (savedInstanceState != null) {
            webView.restoreState(savedInstanceState);
        } else {
            webView.loadUrl("file:///android_asset/www/index.html");
        }
    }

    @Override
    protected void onSaveInstanceState(Bundle outState) {
        super.onSaveInstanceState(outState);
        webView.saveState(outState);
    }

    @Override
    protected void onDestroy() {
        if (webView != null) {
            webView.destroy();
        }
        super.onDestroy();
    }
}
