import { prisma } from "../../../database/client";
import { ITransactionRunner } from "../domain/interfaces/transaction-runner.interface";

export class PrismaTransactionRunner implements ITransactionRunner {
  run<T>(fn: (tx: unknown) => Promise<T>): Promise<T> {
    return prisma.$transaction((tx) => fn(tx));
  }
}
