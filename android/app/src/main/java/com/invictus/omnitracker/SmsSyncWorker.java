package com.invictus.omnitracker;

import android.content.Context;
import android.util.Log;
import androidx.annotation.NonNull;
import androidx.work.Data;
import androidx.work.Worker;
import androidx.work.WorkerParameters;

import org.json.JSONObject;

import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;

/**
 * Reliable background WorkManager worker that posts detected bank SMS transactions
 * to the backend webhook with automatic exponential backoff when offline.
 */
public class SmsSyncWorker extends Worker {

    private static final String TAG = "InvictusSmsSyncWorker";

    public SmsSyncWorker(@NonNull Context context, @NonNull WorkerParameters params) {
        super(context, params);
    }

    @NonNull
    @Override
    public Result doWork() {
        Data input = getInputData();
        String endpoint = input.getString("endpoint");
        String userId = input.getString("userId");
        double amount = input.getDouble("amount", 0.0);
        String type = input.getString("type");
        String merchant = input.getString("merchant");
        String date = input.getString("date");
        String bankName = input.getString("bankName");
        String accountLast4 = input.getString("accountLast4");
        String rawSender = input.getString("rawSender");
        String dedupSignature = input.getString("dedupSignature");

        if (endpoint == null || endpoint.isEmpty() || amount <= 0) {
            return Result.failure();
        }

        HttpURLConnection conn = null;
        try {
            JSONObject payload = new JSONObject();
            payload.put("userId", userId != null ? userId : "");
            payload.put("amount", amount);
            payload.put("type", type != null ? type : "expense");
            payload.put("merchant", merchant != null ? merchant : "UPI Payment");
            payload.put("date", date != null ? date : "");
            payload.put("bankName", bankName != null ? bankName : "Bank");
            payload.put("accountLast4", accountLast4 != null ? accountLast4 : "");
            payload.put("rawSender", rawSender != null ? rawSender : "");
            payload.put("dedupSignature", dedupSignature != null ? dedupSignature : "");

            URL url = new URL(endpoint);
            conn = (HttpURLConnection) url.openConnection();
            conn.setRequestMethod("POST");
            conn.setRequestProperty("Content-Type", "application/json; utf-8");
            conn.setDoOutput(true);
            conn.setConnectTimeout(10000);
            conn.setReadTimeout(10000);

            byte[] bodyBytes = payload.toString().getBytes(StandardCharsets.UTF_8);
            try (OutputStream os = conn.getOutputStream()) {
                os.write(bodyBytes, 0, bodyBytes.length);
            }

            int code = conn.getResponseCode();
            Log.d(TAG, "WorkManager SMS cloud sync HTTP " + code);
            if (code >= 200 && code < 300) {
                return Result.success();
            }
            if (code >= 500 || code == 429) {
                return Result.retry();
            }
            return Result.failure();
        } catch (Exception e) {
            Log.w(TAG, "WorkManager SMS cloud sync failed, scheduling retry", e);
            return Result.retry();
        } finally {
            if (conn != null) {
                conn.disconnect();
            }
        }
    }
}
