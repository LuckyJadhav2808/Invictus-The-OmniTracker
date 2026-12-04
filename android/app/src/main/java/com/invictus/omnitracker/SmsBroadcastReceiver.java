package com.invictus.omnitracker;

import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import android.os.Bundle;
import android.telephony.SmsMessage;
import android.util.Log;
import androidx.core.app.NotificationCompat;
import androidx.work.BackoffPolicy;
import androidx.work.Constraints;
import androidx.work.Data;
import androidx.work.ExistingWorkPolicy;
import androidx.work.NetworkType;
import androidx.work.OneTimeWorkRequest;
import androidx.work.WorkManager;

import org.json.JSONObject;

import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;
import java.util.concurrent.TimeUnit;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Invictus Zero-Knowledge Native SMS Broadcast Receiver
 * Operates in the background even when Invictus is completely closed or killed.
 * Enforces strict TRAI bank whitelist, zero-tolerance OTP dropping,
 * account balance protection, and background sync to MongoDB.
 */
public class SmsBroadcastReceiver extends BroadcastReceiver {

    private static final String TAG = "InvictusSmsReceiver";
    private static final String CHANNEL_ID = "invictus_money_channel";
    private static final String DEFAULT_USER_ID = "user_1kapw9sad_1784744868999";
    private static final String SYNC_ENDPOINT = "https://invictus-the-omni-tracker.vercel.app/api/money/sms-webhook";

    // 1. TRAI Approved Bank Headers (Pre-compiled Regex, supports DLT -S/-T/-P/-G suffixes & FinTechs)
    private static final Pattern BANK_HEADER_PATTERN = Pattern.compile(
            "^(?:[A-Za-z0-9]{2,4}[-_]?)?(HDFC(?:BK)?|SBI(?:NB|PSG|UPI|INB|TXN)?|ICICI(?:B)?|AXIS(?:BK)?|KOTAK(?:B)?|INDUS(?:B)?|YES(?:BNK)?|PNB(?:SMS|TXN)?|PUNJAB|BOI(?:SMS)?|CAN(?:BNK|ARA)?|UBI(?:SMS)?|UNION(?:B)?|IDFC(?:FB)?|FED(?:BNK)?|PAYTM(?:B)?|CRED(?:BK)?|CENT(?:BK)?|BOB(?:SMS|TXN)?|MAH(?:BK|A)?|IOB|UCO(?:BNK)?|RBL(?:BNK)?|AUFIN(?:B)?|BANDH(?:N)?|IDBI(?:BK)?|SC(?:ISMS)?|AMEX(?:IN)?|AIRTEL|JIO(?:BNK)?|PHONEPE|PHONEP|GPAY|GOOGLP|BHIM|NPCI|UPI|ONECRD|ONECARD|JUPITR|FIBANK|SLICE|TATANEU|AMZPAY|INDBNK|INDIANB|BHARATPE|RAZORPAY|CASHFREE)(?:[-_][A-Za-z0-9]+)*$",
            Pattern.CASE_INSENSITIVE
    );

    // 2. Strict OTP Dropper Pattern
    private static final Pattern OTP_PATTERN = Pattern.compile(
            "\\b(otp|one time password|verification code|secret code|cvv|atm pin|upi pin|password|passcode)\\b",
            Pattern.CASE_INSENSITIVE
    );

    // 3. Balance Clause Stripper (Ensures balance is never parsed as transaction amount)
    private static final Pattern BALANCE_STRIPPER = Pattern.compile(
            "(?:\\.|\\s)*(?:Avl\\s*Bal|Avail\\s*Bal|Available\\s*Balance|Bal:|Total\\s*Bal|Clear\\s*Bal|Bal\\s+INR|Bal\\s+Rs).*$",
            Pattern.CASE_INSENSITIVE
    );

    // 4. Amount Pattern (Supports Rs, Re, INR, ₹, and singular Re. 1.00 amounts)
    private static final Pattern AMOUNT_PATTERN = Pattern.compile(
            "(?:(?:Rs\\.?|Re\\.?|INR|₹)\\s*([\\d,]+(?:\\.\\d{1,2})?))|(?:debited\\s*(?:by|with|for)?|spent|paid|sent)\\s*(?:Rs\\.?|Re\\.?|INR|₹)?\\s*([\\d,]+(?:\\.\\d{1,2})?)",
            Pattern.CASE_INSENSITIVE
    );

    // 5. Account Last 4 Digits
    private static final Pattern ACCOUNT_PATTERN = Pattern.compile(
            "(?:A/C|acct|acc|card|ending|vpa|xx|\\*{2,})\\s*([xX*]*(\\d{4}))",
            Pattern.CASE_INSENSITIVE
    );

    // 6. Failed Transaction Pattern
    private static final Pattern FAILED_PATTERN = Pattern.compile(
            "\\b(failed|declined|unsuccessful|aborted|cancelled)\\b",
            Pattern.CASE_INSENSITIVE
    );

    @Override
    public void onReceive(Context context, Intent intent) {
        if (intent == null || !"android.provider.Telephony.SMS_RECEIVED".equals(intent.getAction())) {
            return;
        }

        Bundle bundle = intent.getExtras();
        if (bundle == null) return;

        try {
            Object[] pdus = (Object[]) bundle.get("pdus");
            String format = bundle.getString("format");
            if (pdus == null || pdus.length == 0) return;

            StringBuilder fullBody = new StringBuilder();
            String sender = "";

            for (Object pdu : pdus) {
                SmsMessage message;
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                    message = SmsMessage.createFromPdu((byte[]) pdu, format);
                } else {
                    message = SmsMessage.createFromPdu((byte[]) pdu);
                }
                if (message != null) {
                    sender = message.getDisplayOriginatingAddress();
                    fullBody.append(message.getMessageBody());
                }
            }

            if (sender == null || sender.isEmpty() || fullBody.length() == 0) {
                return;
            }

            final String bodyText = fullBody.toString().replace("\n", " ").trim();

            // Step 1: TRAI Bank Sender Verification OR defensive financial-context check
            boolean isKnownSender = BANK_HEADER_PATTERN.matcher(sender.trim()).matches();
            String bodyLower = bodyText.toLowerCase();
            String bodyUpper = bodyText.toUpperCase();
            boolean hasFinancialContext = (bodyLower.contains("debited") || bodyLower.contains("spent")
                    || bodyLower.contains("paid") || bodyLower.contains("payment")
                    || bodyLower.contains("sent") || bodyLower.contains("withdrawn")
                    || bodyLower.contains("purchase") || bodyLower.contains("deducted")
                    || bodyLower.contains("transfer"))
                    && (bodyUpper.contains("UPI") || bodyUpper.contains("A/C") || bodyUpper.contains("ACCT")
                    || bodyUpper.contains("CARD") || bodyUpper.contains("RS") || bodyUpper.contains("INR")
                    || bodyText.contains("₹"));

            if (!isKnownSender && !hasFinancialContext) {
                return; // Not a financial SMS -> Drop immediately
            }

            // Step 2: Strict Zero-Tolerance OTP Dropper
            if (OTP_PATTERN.matcher(bodyText).find()) {
                Log.d(TAG, "Security Drop: OTP/Sensitive token detected. Aborting.");
                return; // 0 bytes logged or transmitted
            }

            // Step 2b: Failed Transaction Dropper
            if (FAILED_PATTERN.matcher(bodyText).find()) {
                Log.d(TAG, "Failure Drop: Failed/declined transaction. Aborting.");
                return;
            }

            // Step 3: Transaction Intent Check & Outflow Policy
            boolean isDebit = Pattern.compile("(?i)(debited|spent|paid|sent|withdrawn|purchase|deducted|transfer to)").matcher(bodyText).find();
            boolean isCredit = Pattern.compile("(?i)(credited|received|deposited|refunded|reversed|cashback received)").matcher(bodyText).find();
            if (isCredit && !isDebit) {
                Log.d(TAG, "Credit Drop: Inflows dropped to maintain strict outflow focus.");
                return; // Outflow policy
            }
            if (!isDebit) {
                return; // Non-transactional promo SMS -> Drop
            }

            // Step 4: Protect Balance & Extract Amount
            String textForAmount = BALANCE_STRIPPER.matcher(bodyText).replaceAll("");
            Matcher amountMatcher = AMOUNT_PATTERN.matcher(textForAmount);
            if (!amountMatcher.find()) {
                return;
            }

            String rawAmount = amountMatcher.group(1) != null ? amountMatcher.group(1) : amountMatcher.group(2);
            if (rawAmount == null) return;
            double amount = Double.parseDouble(rawAmount.replace(",", ""));
            if (amount <= 0) return;

            // Step 5: Extract Account Last 4
            String accountLast4 = "";
            Matcher accMatcher = ACCOUNT_PATTERN.matcher(bodyText);
            if (accMatcher.find() && accMatcher.group(2) != null) {
                accountLast4 = accMatcher.group(2);
            }

            // Step 6: Identify Bank
            String bankName = "Bank";
            Matcher bankMatcher = BANK_HEADER_PATTERN.matcher(sender.trim());
            if (bankMatcher.find() && bankMatcher.group(1) != null) {
                String code = bankMatcher.group(1).toUpperCase();
                if (code.contains("HDFC")) bankName = "HDFC";
                else if (code.contains("SBI")) bankName = "SBI";
                else if (code.contains("ICICI")) bankName = "ICICI";
                else if (code.contains("AXIS")) bankName = "Axis";
                else if (code.contains("KOTAK")) bankName = "Kotak";
                else if (code.contains("PNB")) bankName = "PNB";
                else if (code.contains("BOI")) bankName = "BOI";
                else if (code.contains("CAN")) bankName = "Canara";
                else if (code.contains("PAYTM")) bankName = "Paytm";
                else if (code.contains("CRED")) bankName = "CRED";
                else if (code.contains("UBI") || code.contains("UNION")) bankName = "Union Bank";
                else if (code.contains("IDFC")) bankName = "IDFC First";
                else bankName = code.replaceAll("(?i)(BK|SMS|PSG)$", "");
            } else if (bodyText.contains("-PNB")) {
                bankName = "PNB";
            }

            // Step 7: Extract Merchant Name
            String rawMerchant = "UPI Payment";
            Pattern debitMerchant = Pattern.compile("(?i)(?:to|at|info:?|vpa|paid to|spent on|transfer to)\\s+([A-Za-z0-9._\\-* ]{2,35}?)(?:\\s*(?:thru|via|on|ref|upi|avail|bal|\\.|/|$))");
            Matcher m = debitMerchant.matcher(textForAmount);
            if (m.find() && m.group(1) != null) {
                rawMerchant = m.group(1).trim();
            }

            // Clean merchant string (strip trailing thru/via UPI)
            String cleanMerchant = rawMerchant
                    .replaceAll("(?i)\\s+(?:thru|through|via)\\b.*$", "")
                    .replaceAll("(?i)(?:\\.|\\s*Ref.*|\\s*UPI.*|\\s*Avail.*|\\s*Bal.*)$", "")
                    .trim();

            String todayDate = new SimpleDateFormat("yyyy-MM-dd", Locale.getDefault()).format(new Date());
            Matcher dtMatcher = Pattern.compile("(?i)Dt\\s*(\\d{2})[-/](\\d{2})[-/](\\d{2,4})").matcher(bodyText);
            if (dtMatcher.find() && dtMatcher.group(1) != null && dtMatcher.group(2) != null && dtMatcher.group(3) != null) {
                String d = dtMatcher.group(1);
                String mo = dtMatcher.group(2);
                String y = dtMatcher.group(3);
                if (y.length() == 2) y = "20" + y;
                todayDate = y + "-" + mo + "-" + d;
            }

            String type = "expense";
            String dedupSig = "sms_dedup_" + Math.abs((amount + "_" + cleanMerchant.toLowerCase().replaceAll("[^a-z0-9]", "") + "_" + todayDate + "_" + accountLast4).hashCode()) + "_" + todayDate.replace("-", "");

            final double finalAmount = amount;
            final String finalMerchant = cleanMerchant;
            final String finalType = type;
            final String finalBank = bankName;
            final String finalAcc = accountLast4;
            final String finalSender = sender;
            final String finalDedup = dedupSig;
            final String finalDate = todayDate;

            // Step 8: Persist locally & fire notification IMMEDIATELY before Android freezes the receiver
            savePendingTransaction(context, finalAmount, finalType, finalMerchant, finalDate, finalBank, finalAcc, finalSender, finalDedup);
            showNotification(context, finalAmount, finalType, finalMerchant, finalBank, finalDedup);

            // Hand cloud sync to WorkManager so Android reliably retries if offline or killed
            enqueueCloudSyncWork(context, finalAmount, finalType, finalMerchant, finalDate, finalBank, finalAcc, finalSender, finalDedup);

        } catch (Exception e) {
            Log.e(TAG, "Error in SMS parsing", e);
        }
    }

    private void savePendingTransaction(Context context, double amount, String type, String merchant, String date, String bank, String acc, String sender, String dedupSig) {
        try {
            android.content.SharedPreferences prefs = context.getSharedPreferences("invictus_sms_prefs", Context.MODE_PRIVATE);
            String existingJson = prefs.getString("pending_transactions", "[]");
            org.json.JSONArray array = new org.json.JSONArray(existingJson);

            // Deduplication check: do not add duplicate pending transaction
            for (int i = 0; i < array.length(); i++) {
                JSONObject item = array.getJSONObject(i);
                if (dedupSig.equals(item.optString("dedupSignature"))) {
                    return;
                }
            }

            JSONObject item = new JSONObject();
            item.put("id", "pending_" + System.currentTimeMillis() + "_" + Math.abs(dedupSig.hashCode() % 10000));
            item.put("amount", amount);
            item.put("type", type);
            item.put("merchant", merchant);
            item.put("date", date);
            item.put("bankName", bank);
            item.put("accountLast4", acc);
            item.put("rawSender", sender);
            item.put("dedupSignature", dedupSig);
            item.put("timestamp", System.currentTimeMillis());

            // Enforce max 20 pending transactions queue (FIFO)
            if (array.length() >= 20) {
                array.remove(0);
            }
            array.put(item);

            prefs.edit().putString("pending_transactions", array.toString()).apply();
            Log.d(TAG, "Saved pending transaction to local prefs: " + merchant + " - " + amount);
        } catch (Exception e) {
            Log.e(TAG, "Failed to save pending transaction locally", e);
        }
    }

    private void enqueueCloudSyncWork(Context context, double amount, String type, String merchant, String date, String bank, String acc, String sender, String dedupSig) {
        try {
            android.content.SharedPreferences prefs = context.getSharedPreferences("invictus_sms_prefs", Context.MODE_PRIVATE);
            String targetUserId = prefs.getString("userId", DEFAULT_USER_ID);
            String targetEndpoint = prefs.getString("endpoint", SYNC_ENDPOINT);

            Data inputData = new Data.Builder()
                    .putString("userId", targetUserId)
                    .putString("endpoint", targetEndpoint)
                    .putDouble("amount", amount)
                    .putString("type", type)
                    .putString("merchant", merchant)
                    .putString("date", date)
                    .putString("bankName", bank)
                    .putString("accountLast4", acc)
                    .putString("rawSender", sender)
                    .putString("dedupSignature", dedupSig)
                    .build();

            Constraints constraints = new Constraints.Builder()
                    .setRequiredNetworkType(NetworkType.CONNECTED)
                    .build();

            OneTimeWorkRequest syncRequest = new OneTimeWorkRequest.Builder(SmsSyncWorker.class)
                    .setInputData(inputData)
                    .setConstraints(constraints)
                    .setBackoffCriteria(BackoffPolicy.EXPONENTIAL, 30, TimeUnit.SECONDS)
                    .build();

            WorkManager.getInstance(context.getApplicationContext())
                    .enqueueUniqueWork("sms_sync_" + dedupSig, ExistingWorkPolicy.KEEP, syncRequest);
        } catch (Exception e) {
            Log.w(TAG, "Failed to enqueue WorkManager SMS sync", e);
        }
    }

    private void showNotification(Context context, double amount, String type, String merchant, String bank, String dedupSig) {
        try {
            NotificationManager nm = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm == null) return;

            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                NotificationChannel channel = new NotificationChannel(
                        CHANNEL_ID,
                        "Money Auto-Tracker Alerts",
                        NotificationManager.IMPORTANCE_HIGH
                );
                channel.setDescription("Instant transaction alerts from Bank SMS");
                channel.enableVibration(true);
                nm.createNotificationChannel(channel);
            }

            Intent tapIntent = new Intent(context, MainActivity.class);
            tapIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
            tapIntent.putExtra("target_tab", "money");
            tapIntent.putExtra("pending_transaction_sig", dedupSig);
            tapIntent.setData(android.net.Uri.parse("https://invictus-the-omni-tracker.vercel.app/money?pending_sms=1&sig=" + dedupSig));

            PendingIntent pendingIntent = PendingIntent.getActivity(
                    context,
                    (int) System.currentTimeMillis(),
                    tapIntent,
                    PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M ? PendingIntent.FLAG_IMMUTABLE : 0)
            );

            // Action 1: Instant 1-Tap Import to Ledger
            Intent importIntent = new Intent(context, MainActivity.class);
            importIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
            importIntent.putExtra("target_tab", "money");
            importIntent.putExtra("action", "import_sms");
            importIntent.putExtra("pending_transaction_sig", dedupSig);
            importIntent.setData(android.net.Uri.parse("https://invictus-the-omni-tracker.vercel.app/money?import_sms=1&sig=" + dedupSig));

            PendingIntent importPendingIntent = PendingIntent.getActivity(
                    context,
                    (int) (System.currentTimeMillis() + 1),
                    importIntent,
                    PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M ? PendingIntent.FLAG_IMMUTABLE : 0)
            );

            // Action 2: Open Pre-filled Transaction Form to Edit Details
            Intent editIntent = new Intent(context, MainActivity.class);
            editIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
            editIntent.putExtra("target_tab", "money");
            editIntent.putExtra("action", "edit_sms");
            editIntent.putExtra("pending_transaction_sig", dedupSig);
            editIntent.setData(android.net.Uri.parse("https://invictus-the-omni-tracker.vercel.app/money?edit_sms=1&sig=" + dedupSig));

            PendingIntent editPendingIntent = PendingIntent.getActivity(
                    context,
                    (int) (System.currentTimeMillis() + 2),
                    editIntent,
                    PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M ? PendingIntent.FLAG_IMMUTABLE : 0)
            );

            boolean isExpense = "expense".equals(type);
            String formattedAmt = (amount % 1 == 0)
                    ? String.format(Locale.getDefault(), "%,.0f", amount)
                    : String.format(Locale.getDefault(), "%,.2f", amount);
            String title = (isExpense ? "⚡ Spent ₹" : "⚡ Received ₹") + formattedAmt + ": " + merchant;
            String body = "Tap to view, or 1-tap Import / Edit (" + bank + ")";

            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                if (androidx.core.content.ContextCompat.checkSelfPermission(context, android.Manifest.permission.POST_NOTIFICATIONS)
                        != android.content.pm.PackageManager.PERMISSION_GRANTED) {
                    Log.w(TAG, "POST_NOTIFICATIONS permission not granted; skipping notification.");
                    return;
                }
            }

            NotificationCompat.Builder builder = new NotificationCompat.Builder(context, CHANNEL_ID)
                    .setSmallIcon(R.drawable.ic_stat_icon)
                    .setContentTitle(title)
                    .setContentText(body)
                    .setStyle(new NotificationCompat.BigTextStyle().bigText("Detected bank payment of ₹" + formattedAmt + " to " + merchant + " (" + bank + "). Tap to review, or select Import / Edit."))
                    .setAutoCancel(true)
                    .setContentIntent(pendingIntent)
                    .addAction(R.drawable.ic_stat_icon, "⚡ Import", importPendingIntent)
                    .addAction(R.drawable.ic_stat_icon, "✎ Edit", editPendingIntent)
                    .setPriority(NotificationCompat.PRIORITY_HIGH)
                    .setDefaults(NotificationCompat.DEFAULT_ALL);

            nm.notify((int) (System.currentTimeMillis() % 100000), builder.build());
        } catch (Exception e) {
            Log.e(TAG, "Failed to post notification", e);
        }
    }
}
