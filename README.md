# টাঙ্গাইল রাইড

## VS Code এ চালানো
1. ZIP extract করে `tangail-game` ফোল্ডারটি VS Code এ খুলুন।
2. Extensions থেকে **Live Server** install করুন।
3. `index.html` এ right click → **Open with Live Server**।

(Node থাকলে terminal এ `npx serve` দিয়েও চলবে।)

## GitHub এ upload
GitHub এ একটি খালি repository বানান, তারপর terminal এ:

    git init
    git add .
    git commit -m "Tangail Ride"
    git branch -M main
    git remote add origin https://github.com/mrjis222-web/chomchom-express.git
    git push -u origin main

## Vercel এ live
vercel.com → GitHub দিয়ে login → Add New Project → repo import →
Framework Preset: **Other**, build command খালি → **Deploy**।

## ম্যাপ
রাস্তা ও জায়গার নাম OpenStreetMap থেকে (Overpass API) আসে; internet লাগবে।
ফাঁকা জায়গার ঘর, গাছ, রঙ ও উচ্চতা game নিজে বানায়।
কেন্দ্র বা এলাকা বদলাতে `game.js` এর `LAT`, `LON`, `R` পরিবর্তন করুন।

## আসল satellite ছবি
1. console.cloud.google.com এ project বানান, billing চা
লু করুন, **Map Tiles API** enable করুন।
2. API key বানিয়ে `config.js` এর `GOOGLE_KEY` তে বসান।
3. Key browser এ দেখা যায়, তাই **HTTP referrer restriction** দিন (localhost ও আপনার vercel domain) এবং quota limit দিন।
4. Public করার আগে Google Maps Platform এর terms ও pricing দেখে নিন।

## আসল 3D গাড়ি
Free license এর `.glb` model download করে নাম দিন `car.glb`, `index.html` এর পাশে রাখুন।
License এ credit চাইলে দিন।
