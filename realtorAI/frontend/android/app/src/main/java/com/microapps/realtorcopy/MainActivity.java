package com.microapps.realtorcopy;

import android.graphics.Color;
import android.os.Bundle;
import android.view.View;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        // Immersive edge-to-edge with transparent status bar; pass exact inset to CSS --safe-top
        WindowCompat.setDecorFitsSystemWindows(getWindow(), false);
        getWindow().setStatusBarColor(Color.TRANSPARENT);

        WindowInsetsControllerCompat controller =
            WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
        if (controller != null) {
            controller.setAppearanceLightStatusBars(true);
        }

        View content = findViewById(android.R.id.content);
        if (content != null) {
            ViewCompat.setOnApplyWindowInsetsListener(content, (v, windowInsets) -> {
                Insets insets = windowInsets.getInsets(WindowInsetsCompat.Type.systemBars());
                float density = getResources().getDisplayMetrics().density;
                int topDp = Math.round(insets.top / density);
                int bottomDp = Math.round(insets.bottom / density);

                v.setPadding(insets.left, 0, insets.right, insets.bottom);

                if (getBridge() != null && getBridge().getWebView() != null) {
                    String js = String.format(
                        "document.documentElement.style.setProperty('--safe-top', '%dpx');" +
                        "document.documentElement.style.setProperty('--safe-bottom', '%dpx');",
                        topDp, bottomDp
                    );
                    getBridge().getWebView().post(() ->
                        getBridge().getWebView().evaluateJavascript(js, null)
                    );
                }
                return WindowInsetsCompat.CONSUMED;
            });
        }
    }
}
