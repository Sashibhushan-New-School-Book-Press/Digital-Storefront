-- "Preparing for dispatch": a step between Processing (staff accepted the
-- order) and Shipping. The customer can cancel until the parcel reaches it,
-- and is emailed at each step. Additive: existing orders keep their status.

ALTER TYPE "ShipmentStatus" ADD VALUE IF NOT EXISTS 'PREPARING' BEFORE 'SHIPPED';
