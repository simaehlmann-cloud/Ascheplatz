package de.ascheplatz.haptics;

import android.os.Build;
import android.view.HapticFeedbackConstants;

import org.apache.cordova.CallbackContext;
import org.apache.cordova.CordovaPlugin;
import org.json.JSONArray;

public class AscheHaptics extends CordovaPlugin {
    @Override
    public boolean execute(String action, JSONArray args, CallbackContext callback) {
        if (!"play".equals(action)) return false;
        final int effect = effect(args.optString(0, "light"));
        cordova.getActivity().runOnUiThread(() -> webView.getView().performHapticFeedback(effect));
        return true;
    }

    private static int effect(String kind) {
        switch (kind) {
            case "medium": return HapticFeedbackConstants.VIRTUAL_KEY;
            case "heavy": return HapticFeedbackConstants.LONG_PRESS;
            case "success":
                return Build.VERSION.SDK_INT >= 30 ? HapticFeedbackConstants.CONFIRM : HapticFeedbackConstants.LONG_PRESS;
            default: return HapticFeedbackConstants.KEYBOARD_TAP;
        }
    }
}
