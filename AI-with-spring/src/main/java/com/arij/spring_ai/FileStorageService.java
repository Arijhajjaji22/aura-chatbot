package com.arij.spring_ai;

import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.*;


@Service
public class FileStorageService {

    private final String uploadDir;

    public FileStorageService() {
        // ✅ Chemin absolu basé sur le working directory
        this.uploadDir = System.getProperty("user.dir") + "/uploads";
        try {
            Files.createDirectories(Paths.get(uploadDir + "/images"));
            Files.createDirectories(Paths.get(uploadDir + "/pdfs"));
            System.out.println("📁 Upload dir: " + uploadDir);
        } catch (IOException e) {
            System.err.println("❌ Impossible de créer les dossiers uploads : " + e.getMessage());
        }
    }

    public String saveFile(MultipartFile file, String type) throws IOException {
    String originalName = file.getOriginalFilename();
    String subDir = "image".equals(type) ? "images" : "pdfs";
    
    // ✅ Garde le nom original mais ajoute un timestamp pour éviter les doublons
    String filename = System.currentTimeMillis() + "_" + originalName;
    
    Path dest = Paths.get(uploadDir, subDir, filename);
    Files.copy(file.getInputStream(), dest, StandardCopyOption.REPLACE_EXISTING);

    String url = "/uploads/" + subDir + "/" + filename;
    System.out.println("💾 Fichier sauvegardé : " + dest.toAbsolutePath());
    return url;
}

    private String getExtension(String filename) {
        if (filename == null || !filename.contains(".")) return "bin";
        return filename.substring(filename.lastIndexOf('.') + 1).toLowerCase();
    }

    public void deleteFile(String url) {
        try {
            String relativePath = url.startsWith("/") ? url.substring(1) : url;
            Path path = Paths.get(uploadDir).getParent().resolve(relativePath);
            Files.deleteIfExists(path);
        } catch (IOException e) {
            System.err.println("⚠️ Impossible de supprimer : " + url);
        }
    }
}