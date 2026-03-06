package com.arij.spring_ai;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.cloud.client.discovery.EnableDiscoveryClient;
@EnableDiscoveryClient
@SpringBootApplication
public class AiWithSpringApplication {

	public static void main(String[] args) {
		SpringApplication.run(AiWithSpringApplication.class, args);
	}

}
