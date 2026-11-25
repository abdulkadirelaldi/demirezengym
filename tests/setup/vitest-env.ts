// Her vitest dosyasından önce: test veritabanını seç (dev DB kirlenmesin).
import { selectTestDatabase } from "./test-db";

selectTestDatabase();
