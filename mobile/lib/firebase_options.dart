// ignore_for_file: type=lint
import 'package:firebase_core/firebase_core.dart' show FirebaseOptions;
import 'package:flutter/foundation.dart'
    show TargetPlatform, defaultTargetPlatform, kIsWeb;

class DefaultFirebaseOptions {
  static FirebaseOptions get currentPlatform {
    if (kIsWeb) {
      return web;
    }
    switch (defaultTargetPlatform) {
      case TargetPlatform.android:
        return android;
      default:
        throw UnsupportedError(
          'DefaultFirebaseOptions are not configured for this platform.',
        );
    }
  }

  static const FirebaseOptions web = FirebaseOptions(
    apiKey: 'AIzaSyA9djds1VNRmbLLNy6gLWZjL2h06d5aYH8',
    appId: '1:755524182690:web:0e7bc41530c4992236adfb',
    messagingSenderId: '755524182690',
    projectId: 'mosque-collection-app',
    authDomain: 'mosque-collection-app.firebaseapp.com',
    storageBucket: 'mosque-collection-app.firebasestorage.app',
    measurementId: 'G-B62YY3MQ16',
  );

  static const FirebaseOptions android = FirebaseOptions(
    apiKey: 'AIzaSyAVYIMJoEWxLfwicyffPFGE5rjxmsKrb4k',
    appId: '1:755524182690:android:fbb7880343499e2236adfb',
    messagingSenderId: '755524182690',
    projectId: 'mosque-collection-app',
    storageBucket: 'mosque-collection-app.firebasestorage.app',
  );
}
