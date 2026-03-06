package com.arij.project;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.cloud.client.discovery.EnableDiscoveryClient;

@EnableDiscoveryClient
@SpringBootApplication
public class SpringsecurityprojectApplication {

	public static void main(String[] args) {
		SpringApplication.run(SpringsecurityprojectApplication.class, args);
	}

}
