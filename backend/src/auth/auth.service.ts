import {
  Injectable,
  OnModuleInit,
  UnauthorizedException,
} from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import * as bcrypt from "bcryptjs";
import { Database } from "../database";
import { BCRYPT_ROUNDS } from "./auth.constants";
import { LoginDto } from "./dto/login.dto";

@Injectable()
export class AuthService implements OnModuleInit {
  private dummyPasswordHash = "";

  constructor(
    private readonly jwt: JwtService,
    private readonly db: Database,
  ) {}

  async onModuleInit() {
    this.dummyPasswordHash = await bcrypt.hash(
      "not-a-real-admin-password",
      BCRYPT_ROUNDS,
    );
  }

  async login(dto: LoginDto) {
    const {
      rows: [admin],
    } = await this.db.query(
      'SELECT id,login,password_hash AS "passwordHash" FROM admins WHERE login=$1',
      [dto.login],
    );
    const passwordHash = admin?.passwordHash ?? this.dummyPasswordHash;
    const matches = await bcrypt.compare(dto.password, passwordHash);
    if (!admin || !matches) {
      throw new UnauthorizedException("Неверный логин или пароль");
    }

    const accessToken = await this.jwt.signAsync({
      sub: admin.id,
      login: admin.login,
    });

    return {
      accessToken,
      admin: { id: admin.id, login: admin.login },
    };
  }

  async me(adminId: number) {
    const {
      rows: [admin],
    } = await this.db.query("SELECT id,login FROM admins WHERE id=$1", [
      adminId,
    ]);
    if (!admin) {
      throw new UnauthorizedException("Сессия недействительна");
    }
    return { id: admin.id, login: admin.login };
  }
}
