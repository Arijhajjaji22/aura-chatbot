package com.arij.spring_ai;

import org.jsoup.Jsoup;
import org.jsoup.nodes.Document;

import org.springframework.stereotype.Service;

@Service
public class WebScrapingService {

    // ✅ Google News RSS — actualités réelles en français
   public String scrapeNews(String query) {
    try {
        String encodedQuery = java.net.URLEncoder.encode(query, "UTF-8");
        String url = "https://news.google.com/rss/search?q=" + encodedQuery + "&hl=fr&gl=FR&ceid=FR:fr";
        
        Document doc = Jsoup.connect(url)
            .userAgent("Mozilla/5.0 (Windows NT 10.0; Win64; x64)")
            .timeout(10000)
            .get();

        StringBuilder sb = new StringBuilder();
        sb.append("=== ACTUALITÉS RÉCENTES ===\n\n");
        
        doc.select("item").stream().limit(8).forEach(item -> {
            String title = item.select("title").text();
            String link = item.select("link").text();
            
            // ✅ Google News encode les liens — récupère le lien réel
            if (link.isEmpty()) {
                link = item.select("guid").text();
            }
            
            String pubDate = item.select("pubDate").text();
            String source = item.select("source").text();
            
            if (!title.isEmpty()) {
                sb.append("TITRE: ").append(title).append("\n");
                sb.append("URL: ").append(link).append("\n");
                if (!source.isEmpty()) sb.append("SOURCE: ").append(source).append("\n");
                if (!pubDate.isEmpty()) sb.append("DATE: ").append(pubDate).append("\n");
                sb.append("\n");
            }
        });

        String result = sb.toString().trim();
        System.out.println("✅ Google News RSS scraped: " + result.length() + " chars");
        return result.length() > 50 ? result : scrapeLeMonde(query);

    } catch (Exception e) {
        System.err.println("❌ Google News error: " + e.getMessage());
        return scrapeLeMonde(query);
    }
}

    // ✅ Fallback — Le Monde
    private String scrapeLeMonde(String query) {
        try {
            String encodedQuery = java.net.URLEncoder.encode(query, "UTF-8");
            String url = "https://www.lemonde.fr/recherche/?keywords=" + encodedQuery;
            
            Document doc = Jsoup.connect(url)
                .userAgent("Mozilla/5.0 (Windows NT 10.0; Win64; x64)")
                .timeout(8000)
                .get();

            StringBuilder sb = new StringBuilder();
            sb.append("=== RÉSULTATS LE MONDE ===\n\n");

            doc.select("h3.article__title, p.article__desc").stream().limit(10).forEach(el ->
                sb.append(el.text()).append("\n")
            );

            String result = sb.toString().trim();
            System.out.println("✅ Le Monde scraped: " + result.length() + " chars");
            return result.length() > 50 ? result : scrapeBBC(query);

        } catch (Exception e) {
            System.err.println("❌ Le Monde error: " + e.getMessage());
            return scrapeBBC(query);
        }
    }

    // ✅ Fallback 2 — BBC France
    private String scrapeBBC(String query) {
        try {
            String encodedQuery = java.net.URLEncoder.encode(query, "UTF-8");
            String url = "https://www.bbc.com/search?q=" + encodedQuery + "&lang=fr";
            
            Document doc = Jsoup.connect(url)
                .userAgent("Mozilla/5.0")
                .timeout(8000)
                .get();

            StringBuilder sb = new StringBuilder();
            doc.select("h3, p").stream().limit(15).forEach(el -> {
                String text = el.text().trim();
                if (text.length() > 20) sb.append(text).append("\n");
            });

            String result = sb.toString().trim();
            return result.isEmpty() ? "⚠️ Aucune actualité trouvée pour : " + query : result;

        } catch (Exception e) {
            return "⚠️ Impossible de récupérer les actualités : " + e.getMessage();
        }
    }

    // ✅ Wikipedia en français
    public String scrapeWikipedia(String topic) {
        try {
            String encodedTopic = java.net.URLEncoder.encode(topic, "UTF-8");
            String url = "https://fr.wikipedia.org/wiki/" + encodedTopic;
            
            Document doc = Jsoup.connect(url)
                .userAgent("Mozilla/5.0")
                .timeout(8000)
                .get();

            StringBuilder sb = new StringBuilder();
            
            // Titre
            String title = doc.select("h1#firstHeading").text();
            if (!title.isEmpty()) sb.append("📖 **").append(title).append("**\n\n");

            // 4 premiers paragraphes significatifs
            doc.select("#mw-content-text p").stream()
                .filter(p -> p.text().length() > 50)
                .limit(4)
                .forEach(p -> sb.append(p.text()).append("\n\n"));

            String result = sb.toString().trim();
            System.out.println("✅ Wikipedia scraped: " + result.length() + " chars");
            return result.isEmpty() ? "Article Wikipedia non trouvé pour : " + topic : result;

        } catch (Exception e) {
            System.err.println("❌ scrapeWikipedia error: " + e.getMessage());
            return "Erreur Wikipedia : " + e.getMessage();
        }
    }

    // ✅ URL directe
    public String scrapeUrl(String url) {
        try {
            Document doc = Jsoup.connect(url)
                .userAgent("Mozilla/5.0")
                .timeout(8000)
                .get();
            return doc.select("p, h1, h2, h3").text();
        } catch (Exception e) {
            return "Impossible de scraper : " + e.getMessage();
        }
    }
}