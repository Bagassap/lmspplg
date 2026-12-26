import { buatProxy } from "@/lib/proxyBackend";

const proxy = buatProxy("magang/absensi/saya/susulan");

export const GET = proxy.GET;
export const POST = proxy.POST;
