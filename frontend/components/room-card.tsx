import Link from "next/link";
import type { AvailableRoom, Room } from "@/lib/api";
import { RoomImage } from "@/components/room-image";
import type { Schedule } from "@/components/schedule-fields";
import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export function RoomDetails({ room }: { room: Room }) {
  return (
    <div className="space-y-1 wrap-anywhere text-muted-foreground">
      <p>
        Kap. {room.capacity} · Gedung {room.building}
      </p>
      <p>{room.facilities.join(", ")}</p>
    </div>
  );
}

export function RoomCard({ room, schedule: { date, start, end } }: { room: AvailableRoom; schedule: Schedule }) {
  return (
    <Card>
      <CardContent className="flex flex-1 flex-col gap-3">
        <RoomImage name={room.name} />
        <h3 className="text-xl wrap-anywhere">{room.name}</h3>
        <RoomDetails room={room} />
        <div className="mt-auto">
          <StatusBadge status={room.available ? "kosong" : "terpakai"} />
        </div>
        {room.available ? (
          <Button asChild>
            <Link
              href={`/reservasi/baru?${new URLSearchParams({ room_id: room.id, date, start, end })}`}
              aria-label={`Pesan ${room.name}`}
            >
              Pesan
            </Link>
          </Button>
        ) : (
          <Button variant="outline" disabled>
            Tidak tersedia
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
