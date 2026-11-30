
package com.example.ticketbooking.config;

import com.example.ticketbooking.security.JwtAuthenticationFilter;
import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

@Configuration
@EnableWebSecurity
@EnableMethodSecurity
@RequiredArgsConstructor
public class SecurityConfig {

    private final JwtAuthenticationFilter jwtAuthenticationFilter;

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http
            .csrf(AbstractHttpConfigurer::disable)
            .cors(cors -> {})
            .sessionManagement(sm ->
                sm.sessionCreationPolicy(SessionCreationPolicy.STATELESS)
            )
            .authorizeHttpRequests(auth -> auth

                // Public authentication endpoints
                .requestMatchers("/api/auth/**").permitAll()

                // Public browsing endpoints (read-only)
                .requestMatchers(HttpMethod.GET,
                    "/api/content/**",
                    "/api/venues/**",
                    "/api/shows/**"
                ).permitAll()

                // Admin endpoints
                .requestMatchers("/api/admin/**")
                    .hasAnyRole("ADMINISTRATOR", "ADMIN")

                // Booking, seat locking and payment require login
                .requestMatchers("/api/bookings/**").authenticated()
                .requestMatchers("/api/seat-locks/**").authenticated()
                .requestMatchers("/api/payments/**").authenticated()

                // Health endpoint
                .requestMatchers("/actuator/health").permitAll()

                // Secure everything else by default
                .anyRequest().authenticated()
            )
            .addFilterBefore(
                jwtAuthenticationFilter,
                UsernamePasswordAuthenticationFilter.class
            );

        return http.build();
    }
}
