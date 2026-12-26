package com.jasmeet.realtimechatapp.service;

import com.jasmeet.realtimechatapp.dtos.LoginRequestDTO;
import com.jasmeet.realtimechatapp.dtos.LoginResponseDTO;
import com.jasmeet.realtimechatapp.dtos.RegisterRequestDTO;
import com.jasmeet.realtimechatapp.dtos.UserDTO;
import com.jasmeet.realtimechatapp.jwt.JwtService;
import com.jasmeet.realtimechatapp.miscellaneous.Role;
import com.jasmeet.realtimechatapp.model.User;
import com.jasmeet.realtimechatapp.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.password.PasswordEncoder;
import com.jasmeet.realtimechatapp.exceptions.InvalidUsernameException;
import com.jasmeet.realtimechatapp.exceptions.UserNotFoundException;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class AuthenticationService {
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager  authenticationManager;
    private final JwtService jwtService;

    public String register(RegisterRequestDTO registerRequestDTO) {
        String username = registerRequestDTO.getUsername() != null ? registerRequestDTO.getUsername().trim() : "";
        String email = registerRequestDTO.getEmail();
        String password = registerRequestDTO.getPassword();
        if (email == null || email.length() > 254 || !email.trim().matches("[^@\\s]+@[^@\\s]+[.][^@\\s]+")) {
            throw new IllegalArgumentException("Enter a valid email address.");
        }
        if (password == null || password.isBlank() || password.length() < 8
                || password.getBytes(java.nio.charset.StandardCharsets.UTF_8).length > 72) {
            throw new IllegalArgumentException("Use at least 8 characters and at most 72 password bytes.");
        }
        if (username.isBlank() || username.length() > 48 || username.contains("/") || username.contains("@")) {
            throw new InvalidUsernameException("Use 1 to 48 characters without @ or /.");
        }
        if(userRepository.existsByUsername(username)) {
            throw new org.springframework.dao.DuplicateKeyException("Username is already in use");
        }
        if(userRepository.existsByEmail(email.trim())) {
            throw new org.springframework.dao.DuplicateKeyException("Email is already in use");
        }
        User user = new User();
        user.setUsername(username);
        user.setEmail(email.trim());
        user.setPassword(passwordEncoder.encode(registerRequestDTO.getPassword()));
        user.setRole(Role.ROLE_USER);
        userRepository.save(user);

        return "User registered successfully";
    }

    public LoginResponseDTO login(LoginRequestDTO loginRequestDTO) {
        String username = loginRequestDTO.getUsername() != null ? loginRequestDTO.getUsername().trim() : "";
        String password = loginRequestDTO.getPassword();

        // 1. If user entered an email address instead of username
        if (username.contains("@")) {
            if (userRepository.existsByEmail(username)) {
                throw new InvalidUsernameException("Please enter your valid username rather than your email address.");
            } else {
                throw new UserNotFoundException("User not exists. Please check your username or sign up.");
            }
        }

        // 2. Check if username exists in database
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new UserNotFoundException("User not exists. Please check your username or sign up."));

        // 3. Authenticate password
        try {
            authenticationManager.authenticate(new UsernamePasswordAuthenticationToken(username, password));
        } catch (BadCredentialsException ex) {
            throw new BadCredentialsException("Wrong password. Please try again.");
        }

        String jwtToken = jwtService.generateToken(user);

        return LoginResponseDTO.builder().token(jwtToken)
                .user(convertToDTO(user)).build();
    }

    public UserDTO convertToDTO(User user) {
        UserDTO userDTO = new UserDTO();
        userDTO.setId(user.getId());
        userDTO.setUsername(user.getUsername());
        userDTO.setEmail(user.getEmail());
        return userDTO;
    }

    public ResponseEntity<String> logout(boolean secureCookie) {
        ResponseCookie responseCookie = ResponseCookie.from("JWT", "")
                .httpOnly(true)
                .secure(secureCookie)
                .path("/")
                .maxAge(0)
                .sameSite("Lax")
                .build();

        return ResponseEntity.ok().header(HttpHeaders.SET_COOKIE, responseCookie.toString())
                .body("Logged Out Successfully");
    }
}
