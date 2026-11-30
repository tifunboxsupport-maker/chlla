import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { CheckCircle2, ShieldCheck } from "lucide-react";
import { OPERATING_MODES, SERVICE_TYPES } from "../../constants/travel";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { bookingService } from "../../services/booking.service";
import { pricingService } from "../../services/pricing.service";
import promotionService from "../../services/promotion.service";
import { vehicleService } from "../../services/vehicle.service";
import { buildIsoDateTime, extractApiError, formatCurrency } from "../../utils/formatters";
import Badge from "../common/Badge";
import Button from "../common/Button";
import Card from "../common/Card";
import Input from "../common/Input";
import Select from "../common/Select";

export default function VehicleBookingFlow({
  vehicle,
  initialParams = {},
  selectedPickupDate = "",
}) {
  const { user, isAuthenticated } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const supportedServices = SERVICE_TYPES.filter((s) =>
    vehicle.serviceTypes?.includes(s.value)
  );
  const supportedModes = OPERATING_MODES.filter(
    (m) => vehicle.operatingMode === "BOTH" || vehicle.operatingMode === m.value
  );

  const [step, setStep] = useState(1);
  const [loadingEstimate, setLoadingEstimate] = useState(false);
  const [couponCode, setCouponCode] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [submittingBooking, setSubmittingBooking] = useState(false);
  const [availabilityResult, setAvailabilityResult] = useState(null);
  const [estimate, setEstimate] = useState(null);
  const [errorMsg, setErrorMsg] = useState("");

  const [trip, setTrip] = useState({
    serviceType:
      initialParams.serviceType || supportedServices[0]?.value || "ONE_WAY",
    operatingMode:
      initialParams.operatingMode || supportedModes[0]?.value || "WITH_DRIVER",
    pickupCity: initialParams.pickupCity || vehicle.city || "",
    pickupAddress: "",
    dropCity: initialParams.dropCity || "",
    dropAddress: "",
    pickupDate: initialParams.pickupDate || "",
    pickupTime: initialParams.pickupTime || "10:00",
    returnDate: initialParams.returnDate || "",
    returnTime: initialParams.returnTime || "18:00",
    estimatedDistanceKm: initialParams.estimatedDistanceKm || "100",
    passengerCount: initialParams.passengerCount || "2",
    luggageCount: "1",
    specialRequests: "",
  });

  useEffect(() => {
    if (selectedPickupDate) {
      setTrip((prev) =>
        prev.pickupDate === selectedPickupDate
          ? prev
          : { ...prev, pickupDate: selectedPickupDate }
      );
    }
  }, [selectedPickupDate]);

  const [contact, setContact] = useState({
    fullName: user?.fullName || "",
    email: user?.email || "",
    phone: user?.phone || "",
  });

  const handleCheckAndEstimate = async (e) => {
    e.preventDefault();
    setErrorMsg("");

    const startAt = buildIsoDateTime(trip.pickupDate, trip.pickupTime);
    const endAt = buildIsoDateTime(
      trip.returnDate || trip.pickupDate,
      trip.returnTime
    );

    if (!startAt || !endAt || new Date(endAt) <= new Date(startAt)) {
      setErrorMsg("Please provide valid pickup and return date/time.");
      return;
    }

    setLoadingEstimate(true);
    try {
      const avail = await vehicleService.checkAvailability({
        vehicleId: vehicle._id,
        startAt,
        endAt,
        serviceType: trip.serviceType,
        operatingMode: trip.operatingMode,
        city: trip.pickupCity,
        estimatedDistanceKm: Number(trip.estimatedDistanceKm || 0),
      });
      setAvailabilityResult(avail);

      if (!avail.available) {
        setErrorMsg(avail.reason || "Vehicle is unavailable for these dates.");
        setLoadingEstimate(false);
        return;
      }

      const est = await pricingService.estimateFare({
        vehicleId: vehicle._id,
        serviceType: trip.serviceType,
        operatingMode: trip.operatingMode,
        city: trip.pickupCity,
        estimatedDistanceKm: Number(trip.estimatedDistanceKm || 0),
        startDateTime: startAt,
        endDateTime: endAt,
      });
      setEstimate(est);
      setStep(2);
    } catch (err) {
      setErrorMsg(extractApiError(err, "Unable to calculate fare estimate"));
    } finally {
      setLoadingEstimate(false);
    }
  };

  const handleConfirmBooking = async () => {
    if (!isAuthenticated) {
      toast.info("Please sign in to confirm your booking.");
      navigate("/login");
      return;
    }

    setErrorMsg("");
    setSubmittingBooking(true);
    try {
      const startAt = buildIsoDateTime(trip.pickupDate, trip.pickupTime);
      const endAt = buildIsoDateTime(
        trip.returnDate || trip.pickupDate,
        trip.returnTime
      );

      const { booking } = await bookingService.createBooking({
        vehicleId: vehicle._id,
        serviceType: trip.serviceType,
        operatingMode: trip.operatingMode,
        pickupLocation: {
          city: trip.pickupCity,
          address: trip.pickupAddress || trip.pickupCity,
        },
        dropLocation: trip.dropCity
          ? { city: trip.dropCity, address: trip.dropAddress || trip.dropCity }
          : undefined,
        startAt,
        endAt,
        passengerCount: Number(trip.passengerCount),
        luggageCount: Number(trip.luggageCount || 0),
        contactDetails: {
          fullName: contact.fullName || user?.fullName,
          email: contact.email || user?.email,
          phone: contact.phone || user?.phone,
        },
        specialRequests: trip.specialRequests,
        estimatedDistanceKm: Number(trip.estimatedDistanceKm || 0),
        couponCode: appliedCoupon?.code || undefined,
        idempotencyKey: `web-${vehicle._id}-${startAt}-${Date.now()}`,
      });

      toast.success(`Booking ${booking.bookingReference} created!`);
      navigate(`/account/bookings/${booking._id}`);
    } catch (err) {
      setErrorMsg(extractApiError(err, "Failed to create booking"));
    } finally {
      setSubmittingBooking(false);
    }
  };

  return (
    <Card className="p-6">
      <div className="mb-5 flex items-center justify-between border-b border-slate-100 pb-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Book This Vehicle</h2>
          <p className="text-xs text-slate-500">
            Step {step} of 3 • Live availability &amp; server-verified pricing
          </p>
        </div>
        <Badge tone="teal">Step {step}/3</Badge>
      </div>

      {errorMsg && (
        <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {errorMsg}
        </div>
      )}

      {step === 1 && (
        <form onSubmit={handleCheckAndEstimate} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <Select
              label="Service Type"
              value={trip.serviceType}
              onChange={(e) => setTrip({ ...trip, serviceType: e.target.value })}
            >
              {supportedServices.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </Select>
            <Select
              label="Operating Mode"
              value={trip.operatingMode}
              onChange={(e) =>
                setTrip({ ...trip, operatingMode: e.target.value })
              }
            >
              {supportedModes.map((m) => (
                <option key={m.value} value={m.value}>
                  {m.label}
                </option>
              ))}
            </Select>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <Input
              label="Pickup City"
              required
              value={trip.pickupCity}
              onChange={(e) => setTrip({ ...trip, pickupCity: e.target.value })}
            />
            <Input
              label="Pickup Address"
              placeholder="Landmark / Airport / Hotel"
              value={trip.pickupAddress}
              onChange={(e) =>
                setTrip({ ...trip, pickupAddress: e.target.value })
              }
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <Input
              label="Drop City (Optional)"
              value={trip.dropCity}
              onChange={(e) => setTrip({ ...trip, dropCity: e.target.value })}
            />
            <Input
              label="Estimated Distance (km)"
              type="number"
              min="0"
              value={trip.estimatedDistanceKm}
              onChange={(e) =>
                setTrip({ ...trip, estimatedDistanceKm: e.target.value })
              }
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <Input
              label="Pickup Date"
              type="date"
              required
              value={trip.pickupDate}
              onChange={(e) => setTrip({ ...trip, pickupDate: e.target.value })}
            />
            <Input
              label="Pickup Time"
              type="time"
              required
              value={trip.pickupTime}
              onChange={(e) => setTrip({ ...trip, pickupTime: e.target.value })}
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <Input
              label="Return Date"
              type="date"
              required
              value={trip.returnDate}
              onChange={(e) => setTrip({ ...trip, returnDate: e.target.value })}
            />
            <Input
              label="Return Time"
              type="time"
              required
              value={trip.returnTime}
              onChange={(e) => setTrip({ ...trip, returnTime: e.target.value })}
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <Input
              label="Passengers"
              type="number"
              min="1"
              max={vehicle.seatingCapacity}
              required
              value={trip.passengerCount}
              onChange={(e) =>
                setTrip({ ...trip, passengerCount: e.target.value })
              }
            />
            <Input
              label="Luggage Bags"
              type="number"
              min="0"
              value={trip.luggageCount}
              onChange={(e) =>
                setTrip({ ...trip, luggageCount: e.target.value })
              }
            />
          </div>

          <Button type="submit" className="w-full" disabled={loadingEstimate}>
            {loadingEstimate
              ? "Checking Availability & Fare..."
              : "Check Availability & Get Fare"}
          </Button>
        </form>
      )}

      {step === 2 && estimate && (
        <div className="space-y-4">
          <div className="flex items-center gap-2 rounded-xl bg-emerald-50 px-3.5 py-2.5 text-sm font-medium text-emerald-800">
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            Vehicle available for selected dates (checked{" "}
            {availabilityResult?.checkedAt ? "just now" : "live"})
          </div>

          <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm">
            <div className="flex justify-between">
              <span className="text-slate-600">Base Fare</span>
              <span className="font-medium">
                {formatCurrency(estimate.breakdown.baseFare, estimate.currency)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">Distance Charges</span>
              <span className="font-medium">
                {formatCurrency(
                  estimate.breakdown.distanceCharges,
                  estimate.currency
                )}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">Duration Charges</span>
              <span className="font-medium">
                {formatCurrency(
                  estimate.breakdown.durationCharges,
                  estimate.currency
                )}
              </span>
            </div>
            {estimate.breakdown.driverCharges > 0 && (
              <div className="flex justify-between">
                <span className="text-slate-600">Driver Allowance</span>
                <span className="font-medium">
                  {formatCurrency(
                    estimate.breakdown.driverCharges,
                    estimate.currency
                  )}
                </span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-slate-600">
                Taxes ({estimate.breakdown.taxes.gstPercentage}% GST)
              </span>
              <span className="font-medium">
                {formatCurrency(
                  estimate.breakdown.taxes.taxAmount,
                  estimate.currency
                )}
              </span>
            </div>
            <div className="flex justify-between border-t border-slate-200 pt-2 text-base font-bold text-slate-900">
              <span>Estimated Rental Total</span>
              <span>
                {formatCurrency(
                  estimate.breakdown.nonRefundableEstimatedTotal,
                  estimate.currency
                )}
              </span>
            </div>
            {estimate.breakdown.refundableSecurityDeposit > 0 && (
              <div className="flex justify-between text-xs text-amber-800">
                <span>Refundable Security Deposit</span>
                <span className="font-semibold">
                  {formatCurrency(
                    estimate.breakdown.refundableSecurityDeposit,
                    estimate.currency
                  )}
                </span>
              </div>
            )}
          </div>

          <div className="flex gap-2">
            <Button variant="outline" onClick={() => setStep(1)} className="flex-1">
              Edit Trip
            </Button>
            <Button onClick={() => setStep(3)} className="flex-1">
              Continue
            </Button>
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="space-y-4">
          {!isAuthenticated && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
              You must{" "}
              <Link to="/login" className="font-semibold underline">
                sign in
              </Link>{" "}
              or{" "}
              <Link to="/register" className="font-semibold underline">
                create a customer account
              </Link>{" "}
              to confirm your booking.
            </div>
          )}

          <Input
            label="Contact Full Name"
            required
            value={contact.fullName}
            onChange={(e) => setContact({ ...contact, fullName: e.target.value })}
          />
          <Input
            label="Contact Email"
            type="email"
            required
            value={contact.email}
            onChange={(e) => setContact({ ...contact, email: e.target.value })}
          />
          <Input
            label="Contact Phone"
            required
            value={contact.phone}
            onChange={(e) => setContact({ ...contact, phone: e.target.value })}
          />
          <Input
            label="Special Requests (Optional)"
            placeholder="Child seat, luggage carrier, etc."
            value={trip.specialRequests}
            onChange={(e) =>
              setTrip({ ...trip, specialRequests: e.target.value })
            }
          />

          <div className="rounded-xl border border-slate-200 p-3 space-y-2">
            <div className="flex items-end gap-2">
              <div className="flex-1">
                <Input
                  label="Promo / Coupon Code (Optional)"
                  placeholder="e.g. SUMMER15"
                  value={couponCode}
                  onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                />
              </div>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={async () => {
                  if (!couponCode.trim()) return;
                  try {
                    const c = await promotionService.validateCoupon({
                      code: couponCode.trim(),
                      bookingCategory: "VEHICLE_RENTAL",
                      vehicleCategoryId: vehicle.categoryId?._id || vehicle.categoryId || undefined,
                      bookingAmount: estimate?.breakdown?.estimatedTotalPayable || 0,
                    });
                    setAppliedCoupon(c);
                    toast.success(`Coupon ${c.code} applied (-${formatCurrency(c.discountAmount)})`);
                  } catch (err) {
                    setAppliedCoupon(null);
                    toast.error(extractApiError(err, "Invalid coupon code"));
                  }
                }}
              >
                Apply
              </Button>
            </div>
            {appliedCoupon && (
              <div className="text-xs text-emerald-700 flex justify-between font-semibold">
                <span>Coupon {appliedCoupon.code} Discount</span>
                <span>-{formatCurrency(appliedCoupon.discountAmount)} (Payable: {formatCurrency(appliedCoupon.finalPayableAmount)})</span>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 text-xs text-slate-500">
            <ShieldCheck className="h-4 w-4 text-teal-600" />
            Payment is not collected at this step. A temporary vehicle hold will
            be created upon booking request.
          </div>

          <div className="flex gap-2">
            <Button variant="outline" onClick={() => setStep(2)} className="flex-1">
              Back
            </Button>
            <Button
              onClick={handleConfirmBooking}
              disabled={submittingBooking}
              className="flex-1"
            >
              {submittingBooking ? "Creating Booking..." : "Confirm Booking Request"}
            </Button>
          </div>
        </div>
      )}
    </Card>
  );
}
