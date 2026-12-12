using GharMitra.Domain.Common;
using GharMitra.Domain.Enums;

namespace GharMitra.Domain.Entities;

public class Booking : BaseEntity
{
    public string BookingNumber { get; set; } = string.Empty;

    // ─── Relationships ───
    public Guid CustomerId { get; set; }
    public Customer Customer { get; set; } = null!;
    public Guid ServiceId { get; set; }
    public Service Service { get; set; } = null!;

    // ─── Scheduling ───
    public DateTime ScheduledStartUtc { get; set; }
    public int DurationMinutes { get; set; }

    // ─── Address ───
    public string AddressLine { get; set; } = string.Empty;
    public string City { get; set; } = string.Empty;
    public string? Pincode { get; set; }
    public string? Notes { get; set; }

    // ─── Location tracking ───
    public double? Latitude { get; set; }
    public double? Longitude { get; set; }

    // ─── Pricing ───
    public decimal TotalAmount { get; set; }
    public decimal OriginalAmount { get; set; }
    public decimal? DiscountAmount { get; set; }

    // ─── Status ───
    public BookingStatus Status { get; set; } = BookingStatus.Pending;
    public PaymentStatus PaymentStatus { get; set; } = PaymentStatus.Unpaid;

    // ─── Razorpay ───
    public string? RazorpayOrderId { get; set; }
    public string? RazorpayPaymentId { get; set; }

    // ─── Cancellation ───
    public DateTime? CancelledAtUtc { get; set; }
    public string? CancellationReason { get; set; }

    // ─── Assignment ───
    public BookingAssignment? Assignment { get; set; }

    // ─── Refund tracking ───
    public decimal? RefundAmount { get; set; }
    public DateTime? RefundedAtUtc { get; set; }
    public string? RefundReason { get; set; }

    // ─── Coupon tracking ───
    public Guid? AppliedCouponId { get; set; }
    public Coupon? AppliedCoupon { get; set; }

    // ─── SOS (safety) ───
    public DateTime? SosTriggeredAtUtc { get; set; }
    public string? SosReason { get; set; }
    public DateTime? SosAcknowledgedAtUtc { get; set; }

    // ─── Test data flag ───
    public bool IsTest { get; set; } = false;

    // ─── Recurring bookings ───
    public Guid? RecurrenceGroupId { get; set; }
    public bool IsRecurring { get; set; } = false;
    public string? RecurrenceRule { get; set; }  // "Weekly" | "BiWeekly" | "Monthly"
    public int RecurrenceIndex { get; set; } = 0;  // 1, 2, 3... within the series
    public int RecurrenceCount { get; set; } = 1;  // total bookings in the series
}