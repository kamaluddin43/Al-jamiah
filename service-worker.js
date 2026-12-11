// ==========================================
// FIREBASE CLOUD MESSAGING - BACKGROUND
// ==========================================

// Firebase Compat SDK (Service Worker-এর জন্য)
importScripts('https://www.gstatic.com/firebasejs/10.12.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.12.0/firebase-messaging-compat.js');

// Firebase Configuration
firebase.initializeApp({
    apiKey: "AIzaSyCGZM2C4J5L7g1soLweHFvAH9erGVdOodY",
    authDomain: "al-jamiah.firebaseapp.com",
    projectId: "al-jamiah",
    storageBucket: "al-jamiah.firebasestorage.app",
    messagingSenderId: "453999340546",
    appId: "1:453999340546:web:0201175936e85c33bd4b1b"
});

const messaging = firebase.messaging();

// অ্যাপ বন্ধ বা ব্যাকগ্রাউন্ডে থাকলে নোটিফিকেশন
messaging.onBackgroundMessage((payload) => {
    console.log('Background Message:', payload);

    const notificationTitle =
        payload.notification?.title || 'আল-জামিয়াহ';

    const notificationOptions = {
        body: payload.notification?.body || 'নতুন একটি নোটিফিকেশন এসেছে।',
        icon: './logo.png',
        badge: './logo.png',
        data: payload.data || {}
    };

    return self.registration.showNotification(
        notificationTitle,
        notificationOptions
    );
});


// ==========================================
// PWA CACHE SYSTEM (সংশোধিত সংস্করণ)
// ==========================================

// ক্যাশ ভার্সন আপডেট (প্রতিবার মূল পরিবর্তনের সময় সংস্করণ নম্বর আপডেট করুন)
const CACHE_NAME = 'al-jamiah-v7.4.1'; // সংস্করণ নম্বর সামঞ্জস্য করা হয়েছে

// স্থানীয় মূল রিসোর্স (এগুলো অবশ্যই ক্যাশে করতে হবে, অন্যথায় PWA ইনস্টলেশন ব্যর্থ হবে)
const CORE_ASSETS = [
    './',
    'index.html',
    'manifest.json'
];

// বাহ্যিক/ঐচ্ছিক রিসোর্স (ব্যর্থ হলেও ইনস্টলেশনকে প্রভাবিত করবে না)
const OPTIONAL_ASSETS = [
    'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css',
    'https://fonts.googleapis.com/css2?family=Amiri:wght@400;700&family=Hind+Siliguri:wght@400;500;600;700&family=Noto+Naskh+Arabic:wght@400;600;700&display=swap',
    'https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js'
];


// Install Event - মূল রিসোর্স অবশ্যই ক্যাশে করতে হবে, ঐচ্ছিক রিসোর্স ত্রুটি সহনশীল
self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME).then(async (cache) => {
            console.log('Opened cache');

            // ১. প্রথমে মূল রিসোর্স ক্যাশে করুন (ব্যর্থ হলে সরাসরি এরর দিন, কারণ এটি PWA ইনস্টলেশনের ভিত্তি)
            try {
                await cache.addAll(CORE_ASSETS);
                console.log('Core assets cached successfully');
            } catch (error) {
                console.error('Core assets cache failed:', error);
                // মূল রিসোর্স ব্যর্থ হলে, পরবর্তী ঐচ্ছিক রিসোর্স চালিয়ে যাওয়ার প্রয়োজন নেই, সরাসরি SW ইনস্টলেশন ব্যর্থ হতে দিন
                throw error;
            }

            // ২. ঐচ্ছিক রিসোর্স আলাদাভাবে ক্যাশে করুন, একটি ব্যর্থ হলেও অন্যগুলো এবং SW ইনস্টলেশনকে প্রভাবিত করবে না
            for (const url of OPTIONAL_ASSETS) {
                try {
                    // ক্রস-ডোমেইন রিসোর্সের জন্য no-cors মোড ব্যবহার করুন, যাতে CORS নীতি দ্বারা ব্লক না হয়
                    const request = new Request(url, { mode: 'no-cors' });
                    const response = await fetch(request);
                    // no-cors response এর status হলো opaque, 0 বা 200 হতে পারে, শুধুমাত্র সফলভাবে response পাওয়া গেলেই ক্যাশে করুন
                    if (response) {
                        await cache.put(url, response);
                        console.log('Optional asset cached:', url);
                    }
                } catch (err) {
                    // ঐচ্ছিক রিসোর্স ক্যাশে ব্যর্থ হলে, শুধু লগ রেকর্ড করুন, throw করবেন না
                    console.warn('Optional asset cache skipped:', url, err);
                }
            }
        })
    );

    // নতুন SW কে অবিলম্বে অপেক্ষমাণ অবস্থা এড়িয়ে সরাসরি সক্রিয় হতে দিন
    self.skipWaiting();
});


// Activate Event - পুরোনো ক্যাশে পরিষ্কার করুন
self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys().then((cacheNames) => {
            return Promise.all(
                cacheNames.map((cacheName) => {
                    if (cacheName !== CACHE_NAME) {
                        console.log('Deleting old cache:', cacheName);
                        return caches.delete(cacheName);
                    }
                })
            );
        })
    );

    // নতুন SW কে অবিলম্বে নিয়ন্ত্রণ নিতে দিন
    self.clients.claim();
});


// Fetch Event
self.addEventListener('fetch', (event) => {
    // Firebase/API এবং non-GET request ক্যাশ হবে না
    if (
        event.request.url.includes('firestore.googleapis.com') ||
        event.request.url.includes('identitytoolkit') ||
        event.request.url.includes('fcmregistrations.googleapis.com') ||
        event.request.url.includes('firebaseinstallations.googleapis.com') ||
        event.request.method !== 'GET'
    ) {
        return;
    }

    const url = new URL(event.request.url);

    // শুধু একই ডোমেইনের ফাইল ক্যাশ হবে
    if (url.origin !== self.location.origin) {
        return;
    }

    event.respondWith(
        caches.match(event.request).then((response) => {
            // ক্যাশে হিট হলে সরাসরি ফেরত দিন
            if (response) {
                return response;
            }

            // ক্যাশে মিস হলে নেটওয়ার্ক অনুরোধ করুন
            return fetch(event.request).then((fetchResponse) => {
                // সফলভাবে response পাওয়া গেলে এবং GET অনুরোধ হলে ক্যাশে করুন
                if (fetchResponse.status === 200 && event.request.method === 'GET') {
                    const responseToCache = fetchResponse.clone();
                    caches.open(CACHE_NAME).then((cache) => {
                        cache.put(event.request, responseToCache);
                    });
                }
                return fetchResponse;
            }).catch(() => {
                // নেটওয়ার্ক ব্যর্থ হলে এবং অনুরোধটি নেভিগেশন টাইপ হলে, ফলব্যাক হিসেবে index.html ফেরত দিন
                if (event.request.mode === 'navigate') {
                    return caches.match('index.html');
                }
                // অন্যান্য ধরনের অনুরোধের জন্য, খালি response বা এরর ফেরত দিন
                return new Response('Offline', { status: 503, statusText: 'Offline' });
            });
        })
    );
});
