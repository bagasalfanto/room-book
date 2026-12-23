"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { PageHeader } from "@/components/page-header";
import { ReservationForm, ReservationFormSkeleton } from "@/components/reservation-form";
import { defaultSchedule, scheduleErrors } from "@/components/schedule-fields";

function FormFromQuery() {
  const params = useSearchParams();
  const get = (name: string) => params.get(name) ?? "";
  const query = { date: get("date"), start: get("start"), end: get("end") };
  const errors = scheduleErrors(query);
  const defaults = defaultSchedule();
  // Jam dipakai berpasangan, supaya jam bawaan tidak bercampur menjadi rentang yang salah.
  const { start, end } = errors.start || errors.end ? defaults : query;
  const date = errors.date ? defaults.date : query.date;
  return <ReservationForm initial={{ room_id: get("room_id"), date, start, end, purpose: "" }} />;
}

export default function NewReservationPage() {
  return (
    <>
      <PageHeader title="Reservasi baru" />
      <Suspense fallback={<ReservationFormSkeleton />}>
        <FormFromQuery />
      </Suspense>
    </>
  );
}
