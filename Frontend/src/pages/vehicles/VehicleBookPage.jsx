import { useEffect, useState } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import VehicleBookingFlow from "../../components/booking/VehicleBookingFlow";
import Seo from "../../components/common/Seo";
import { ErrorState, LoadingState } from "../../components/common/StateViews";
import PageContainer from "../../components/layout/PageContainer";
import { vehicleService } from "../../services/vehicle.service";
import { extractApiError } from "../../utils/formatters";

export default function VehicleBookPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const [vehicle, setVehicle] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    vehicleService
      .getVehicleById(id)
      .then((veh) => {
        if (active) setVehicle(veh);
      })
      .catch((err) => {
        if (active) {
          setError(extractApiError(err, "Unable to load vehicle details"));
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  if (loading) return <LoadingState message="Loading trip details..." />;
  if (error || !vehicle) {
    return (
      <PageContainer className="py-12">
        <ErrorState
          title="Vehicle unavailable"
          message={error || "Vehicle not found"}
        />
      </PageContainer>
    );
  }

  const initialParams = {
    pickupCity: searchParams.get("pickupCity") || vehicle.city,
    dropCity: searchParams.get("dropCity") || "",
    pickupDate: searchParams.get("pickupDate") || "",
    pickupTime: searchParams.get("pickupTime") || "10:00",
    returnDate: searchParams.get("returnDate") || "",
    returnTime: searchParams.get("returnTime") || "18:00",
    serviceType: searchParams.get("serviceType") || "",
    operatingMode: "WITH_DRIVER",
    passengerCount: searchParams.get("passengerCount") || "2",
    estimatedDistanceKm: searchParams.get("estimatedDistanceKm") || "100",
  };

  return (
    <>
      <Seo
        title={`Trip Details — ${vehicle.vehicleName}`}
        description={`Complete your trip details and book ${vehicle.vehicleName} in ${vehicle.city}.`}
        canonicalPath={`/vehicles/${id}/book`}
      />

      <div className="min-h-screen bg-slate-50 pt-3 sm:py-8">
        <div className="mx-auto max-w-2xl px-4">
          <VehicleBookingFlow
            vehicle={vehicle}
            initialParams={initialParams}
            standalonePage
          />
        </div>
      </div>
    </>
  );
}
