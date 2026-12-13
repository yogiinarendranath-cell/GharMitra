using GharMitra.Domain.Enums;

namespace GharMitra.Application.Bookings;

public record RefundRequest(string Reason);

public record CreateBookingRequest(
    Guid ServiceId,
    DateTime ScheduledStartUtc,
    int DurationMinutes,
    string AddressLine,
    string City,
    string? Pincode,
    string? Notes,
    string? RecurrenceRule = null,
    int RecurrenceCount = 1);

public record RefundResultDto(
    bool Success,
    decimal AmountRefunded,
    string Reason,
    string Message);

public record CancelBookingRequest(string? Reason);

public record BookingDto(
    Guid Id,
    string BookingNumber,
    string ServiceName,
    DateTime ScheduledStartUtc,
    int DurationMinutes,
    string AddressLine,
    string City,
    decimal TotalAmount,
    string Status,
    string PaymentStatus,
    string? ProfessionalName,
    double? ProfessionalLatitude,
    double? ProfessionalLongitude,
    decimal? RefundAmount,
    DateTime? RefundedAtUtc,
    string? RefundReason,
    Guid? RecurrenceGroupId,
    bool IsRecurring,
    string? RecurrenceRule,
    int RecurrenceIndex,
    int RecurrenceCount,
    DateTime? SosTriggeredAtUtc,
    string? SosReason,
    DateTime? SosAcknowledgedAtUtc,
    string? RazorpayPaymentId,
    DateTime CreatedAtUtc,
    bool IsTest = false);

public record AssignBookingRequest(Guid ProfessionalId);

public record SosRequest(string? Reason);

public record AdminProfessionalDto(
    Guid Id,
    string FullName,
    string City,
    bool IsVerified,
    bool IsAvailable,
    decimal Rating);