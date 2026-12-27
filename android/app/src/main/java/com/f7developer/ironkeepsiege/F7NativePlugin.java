package com.f7developer.ironkeepsiege;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.util.DisplayMetrics;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.widget.FrameLayout;

import androidx.annotation.NonNull;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;

import com.android.billingclient.api.AcknowledgePurchaseParams;
import com.android.billingclient.api.BillingClient;
import com.android.billingclient.api.BillingClientStateListener;
import com.android.billingclient.api.BillingFlowParams;
import com.android.billingclient.api.BillingResult;
import com.android.billingclient.api.ProductDetails;
import com.android.billingclient.api.PendingPurchasesParams;
import com.android.billingclient.api.Purchase;
import com.android.billingclient.api.PurchasesUpdatedListener;
import com.android.billingclient.api.QueryProductDetailsParams;
import com.android.billingclient.api.QueryPurchasesParams;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.gms.ads.AdError;
import com.google.android.gms.ads.AdRequest;
import com.google.android.gms.ads.AdSize;
import com.google.android.gms.ads.AdView;
import com.google.android.gms.ads.FullScreenContentCallback;
import com.google.android.gms.ads.LoadAdError;
import com.google.android.gms.ads.MobileAds;
import com.google.android.gms.ads.interstitial.InterstitialAd;
import com.google.android.gms.ads.interstitial.InterstitialAdLoadCallback;
import com.google.android.gms.ads.rewarded.RewardedAd;
import com.google.android.gms.ads.rewarded.RewardedAdLoadCallback;

import java.util.Collections;
import java.util.List;

@CapacitorPlugin(name = "F7Native")
public class F7NativePlugin extends Plugin implements PurchasesUpdatedListener {

    private AdView bannerView;
    private InterstitialAd interstitialAd;
    private RewardedAd rewardedAd;
    private boolean adsRemoved = false;

    private BillingClient billingClient;
    private PluginCall pendingPurchaseCall;

    private void ensureBillingConnected(Runnable onReady) {
        if (billingClient == null) {
            billingClient = BillingClient.newBuilder(getContext())
                    .setListener(this)
                    .enablePendingPurchases(PendingPurchasesParams.newBuilder().enableOneTimeProducts().build())
                    .build();
        }
        if (billingClient.isReady()) {
            onReady.run();
            return;
        }
        billingClient.startConnection(new BillingClientStateListener() {
            @Override
            public void onBillingSetupFinished(@NonNull BillingResult result) {
                if (result.getResponseCode() == BillingClient.BillingResponseCode.OK) {
                    onReady.run();
                } else if (pendingPurchaseCall != null) {
                    JSObject ret = new JSObject();
                    ret.put("purchased", false);
                    pendingPurchaseCall.resolve(ret);
                    pendingPurchaseCall = null;
                }
            }

            @Override
            public void onBillingServiceDisconnected() {
                // Reconnect automatically on next call
            }
        });
    }

    @PluginMethod
    public void initAds(PluginCall call) {
        adsRemoved = call.getBoolean("removeAds", false);
        Activity activity = getActivity();
        if (activity == null) {
            call.resolve(new JSObject().put("ready", false));
            return;
        }
        activity.runOnUiThread(() -> {
            MobileAds.initialize(activity, status -> {
                if (!adsRemoved) {
                    preloadInterstitial();
                }
                preloadRewarded();
            });
            call.resolve(new JSObject().put("ready", true));
        });
    }

    private void preloadInterstitial() {
        Activity activity = getActivity();
        if (activity == null || adsRemoved) return;
        String unitId = activity.getString(R.string.admob_interstitial_id);
        InterstitialAd.load(activity, unitId, new AdRequest.Builder().build(), new InterstitialAdLoadCallback() {
            @Override
            public void onAdLoaded(@NonNull InterstitialAd ad) {
                interstitialAd = ad;
            }

            @Override
            public void onAdFailedToLoad(@NonNull LoadAdError err) {
                interstitialAd = null;
            }
        });
    }

    private void preloadRewarded() {
        Activity activity = getActivity();
        if (activity == null) return;
        String unitId = activity.getString(R.string.admob_rewarded_id);
        RewardedAd.load(activity, unitId, new AdRequest.Builder().build(), new RewardedAdLoadCallback() {
            @Override
            public void onAdLoaded(@NonNull RewardedAd ad) {
                rewardedAd = ad;
            }

            @Override
            public void onAdFailedToLoad(@NonNull LoadAdError err) {
                rewardedAd = null;
            }
        });
    }

    @PluginMethod
    public void setBannerVisible(PluginCall call) {
        boolean visible = call.getBoolean("visible", true);
        if (!visible) {
            adsRemoved = !visible && adsRemoved;
        }
        Activity activity = getActivity();
        if (activity == null) {
            call.resolve(new JSObject().put("visible", false));
            return;
        }
        activity.runOnUiThread(() -> {
            if (!visible || adsRemoved) {
                if (bannerView != null) {
                    ViewGroup parent = (ViewGroup) bannerView.getParent();
                    if (parent != null) parent.removeView(bannerView);
                    bannerView.destroy();
                    bannerView = null;
                }
                call.resolve(new JSObject().put("visible", false));
                return;
            }
            if (bannerView == null) {
                bannerView = new AdView(activity);
                bannerView.setAdUnitId(activity.getString(R.string.admob_banner_id));
                bannerView.setAdSize(AdSize.BANNER);
                FrameLayout.LayoutParams lp = new FrameLayout.LayoutParams(
                        FrameLayout.LayoutParams.WRAP_CONTENT,
                        FrameLayout.LayoutParams.WRAP_CONTENT,
                        Gravity.BOTTOM | Gravity.CENTER_HORIZONTAL
                );
                // SafeArea margin above native Android navigation bar
                WindowInsetsCompat insets = ViewCompat.getRootWindowInsets(activity.getWindow().getDecorView());
                int bottomInset = insets != null ? insets.getInsets(WindowInsetsCompat.Type.systemBars()).bottom : 0;
                lp.bottomMargin = bottomInset;
                activity.addContentView(bannerView, lp);
                bannerView.loadAd(new AdRequest.Builder().build());
            } else {
                bannerView.setVisibility(View.VISIBLE);
            }
            call.resolve(new JSObject().put("visible", true));
        });
    }

    @PluginMethod
    public void showInterstitial(PluginCall call) {
        Activity activity = getActivity();
        if (activity == null || adsRemoved || interstitialAd == null) {
            call.resolve(new JSObject().put("shown", false));
            return;
        }
        activity.runOnUiThread(() -> {
            interstitialAd.setFullScreenContentCallback(new FullScreenContentCallback() {
                @Override
                public void onAdDismissedFullScreenContent() {
                    interstitialAd = null;
                    preloadInterstitial();
                    call.resolve(new JSObject().put("shown", true));
                }

                @Override
                public void onAdFailedToShowFullScreenContent(@NonNull AdError adError) {
                    interstitialAd = null;
                    preloadInterstitial();
                    call.resolve(new JSObject().put("shown", false));
                }
            });
            interstitialAd.show(activity);
        });
    }

    @PluginMethod
    public void showRewarded(PluginCall call) {
        Activity activity = getActivity();
        if (activity == null || rewardedAd == null) {
            preloadRewarded();
            call.resolve(new JSObject().put("rewarded", false));
            return;
        }
        activity.runOnUiThread(() -> {
            final boolean[] earned = {false};
            rewardedAd.setFullScreenContentCallback(new FullScreenContentCallback() {
                @Override
                public void onAdDismissedFullScreenContent() {
                    rewardedAd = null;
                    preloadRewarded();
                    call.resolve(new JSObject().put("rewarded", earned[0]));
                }

                @Override
                public void onAdFailedToShowFullScreenContent(@NonNull AdError adError) {
                    rewardedAd = null;
                    preloadRewarded();
                    call.resolve(new JSObject().put("rewarded", false));
                }
            });
            rewardedAd.show(activity, rewardItem -> earned[0] = true);
        });
    }

    @PluginMethod
    public void purchaseRemoveAds(PluginCall call) {
        Activity activity = getActivity();
        if (activity == null) {
            call.resolve(new JSObject().put("purchased", false));
            return;
        }
        pendingPurchaseCall = call;
        String sku = activity.getString(R.string.iap_remove_ads_sku);
        ensureBillingConnected(() -> {
            QueryProductDetailsParams params = QueryProductDetailsParams.newBuilder()
                    .setProductList(Collections.singletonList(
                            QueryProductDetailsParams.Product.newBuilder()
                                    .setProductId(sku)
                                    .setProductType(BillingClient.ProductType.INAPP)
                                    .build()
                    )).build();
            billingClient.queryProductDetailsAsync(params, (billingResult, productDetailsResult) -> {
                List<ProductDetails> list = productDetailsResult == null ? null : productDetailsResult.getProductDetailsList();
                if (billingResult.getResponseCode() == BillingClient.BillingResponseCode.OK && list != null && !list.isEmpty()) {
                    ProductDetails details = list.get(0);
                    BillingFlowParams flowParams = BillingFlowParams.newBuilder()
                            .setProductDetailsParamsList(Collections.singletonList(
                                    BillingFlowParams.ProductDetailsParams.newBuilder()
                                            .setProductDetails(details)
                                            .build()
                            )).build();
                    activity.runOnUiThread(() -> billingClient.launchBillingFlow(activity, flowParams));
                } else if (pendingPurchaseCall != null) {
                    pendingPurchaseCall.resolve(new JSObject().put("purchased", false));
                    pendingPurchaseCall = null;
                }
            });
        });
    }

    @Override
    public void onPurchasesUpdated(@NonNull BillingResult result, List<Purchase> purchases) {
        boolean owned = false;
        if (result.getResponseCode() == BillingClient.BillingResponseCode.OK && purchases != null) {
            String sku = getContext().getString(R.string.iap_remove_ads_sku);
            for (Purchase p : purchases) {
                if (p.getProducts().contains(sku) && p.getPurchaseState() == Purchase.PurchaseState.PURCHASED) {
                    owned = true;
                    adsRemoved = true;
                    if (!p.isAcknowledged()) {
                        billingClient.acknowledgePurchase(
                                AcknowledgePurchaseParams.newBuilder().setPurchaseToken(p.getPurchaseToken()).build(),
                                br -> {}
                        );
                    }
                }
            }
        }
        if (pendingPurchaseCall != null) {
            pendingPurchaseCall.resolve(new JSObject().put("purchased", owned));
            pendingPurchaseCall = null;
        }
    }

    @PluginMethod
    public void restorePurchases(PluginCall call) {
        String sku = getContext().getString(R.string.iap_remove_ads_sku);
        ensureBillingConnected(() -> {
            QueryPurchasesParams params = QueryPurchasesParams.newBuilder()
                    .setProductType(BillingClient.ProductType.INAPP)
                    .build();
            billingClient.queryPurchasesAsync(params, (result, purchases) -> {
                boolean hasRemoveAds = false;
                if (result.getResponseCode() == BillingClient.BillingResponseCode.OK && purchases != null) {
                    for (Purchase p : purchases) {
                        if (p.getProducts().contains(sku) && p.getPurchaseState() == Purchase.PurchaseState.PURCHASED) {
                            hasRemoveAds = true;
                            adsRemoved = true;
                        }
                    }
                }
                call.resolve(new JSObject().put("removeAds", hasRemoveAds));
            });
        });
    }

    @PluginMethod
    public void shareGame(PluginCall call) {
        Activity activity = getActivity();
        if (activity == null) {
            call.resolve();
            return;
        }
        String title = call.getString("title", "Iron Keep: Siege Idle");
        String text = call.getString("text", "");
        String url = call.getString("url", "");
        Intent sendIntent = new Intent(Intent.ACTION_SEND);
        sendIntent.setType("text/plain");
        sendIntent.putExtra(Intent.EXTRA_SUBJECT, title);
        sendIntent.putExtra(Intent.EXTRA_TEXT, text + " " + url);
        activity.startActivity(Intent.createChooser(sendIntent, "Share Iron Keep: Siege Idle"));
        call.resolve();
    }

    @PluginMethod
    public void openStoreRating(PluginCall call) {
        Activity activity = getActivity();
        if (activity == null) {
            call.resolve();
            return;
        }
        String pkg = activity.getPackageName();
        try {
            activity.startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse("market://details?id=" + pkg)));
        } catch (Exception e) {
            activity.startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse("https://play.google.com/store/apps/details?id=" + pkg)));
        }
        call.resolve();
    }

    @PluginMethod
    public void getSafeAreaInsets(PluginCall call) {
        Activity activity = getActivity();
        if (activity == null) {
            call.resolve(new JSObject().put("top", 0).put("bottom", 0));
            return;
        }
        activity.runOnUiThread(() -> {
            DisplayMetrics dm = activity.getResources().getDisplayMetrics();
            float density = dm.density > 0 ? dm.density : 1f;
            WindowInsetsCompat insets = ViewCompat.getRootWindowInsets(activity.getWindow().getDecorView());
            int topPx = 0;
            int bottomPx = 0;
            if (insets != null) {
                Insets bars = insets.getInsets(WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout());
                topPx = bars.top;
                bottomPx = bars.bottom;
            }
            JSObject ret = new JSObject();
            ret.put("top", Math.round(topPx / density));
            ret.put("bottom", Math.round(bottomPx / density));
            call.resolve(ret);
        });
    }
}
