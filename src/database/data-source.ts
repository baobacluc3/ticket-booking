import 'reflect-metadata';
import { DataSource } from 'typeorm';
import { databaseOptions } from './database.options';

// Used by the TypeORM command line only. The app builds its own connection.
export default new DataSource(databaseOptions());
