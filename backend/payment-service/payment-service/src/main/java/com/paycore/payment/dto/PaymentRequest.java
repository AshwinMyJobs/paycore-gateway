package com.paycore.payment.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

public record PaymentRequest(
        @NotBlank String merchantId,
        @NotNull @Positive Long amountPaise,
        @NotBlank String currency,
        @NotBlank String paymentMethod
) {}
