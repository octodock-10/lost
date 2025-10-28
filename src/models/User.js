import crypto from 'crypto';
import { v4 as uuidv4 } from 'uuid';

/**
 * Simple in‑memory User model.
 * In a real application this would interface with a database layer.
 */
class User {
  constructor({ id, name, email, passwordHash }) {
    this.id = id;
    this.name = name;
    this.email = email;
    this.passwordHash = passwordHash;
  }

  /**
   * Hash a plain text password using PBKDF2.
   * Returns the stored format: `${salt}$${hash}`
   */
  static hashPassword(plainPassword) {
    const salt = crypto.randomBytes(16).toString('hex');
    const hash = crypto.pbkdf2Sync(plainPassword, salt, 100000, 64, 'sha512').toString('hex');
    return `${salt}$${hash}`;
  }

  /**
   * Verify a plain text password against a stored hash.
   */
  static verifyPassword(plainPassword, storedHash) {
    const [salt, hash] = storedHash.split('$');
    const derivedHash = crypto.pbkdf2Sync(plainPassword, salt, 100000, 64, 'sha512').toString('hex');
    return crypto.timingSafeEqual(Buffer.from(hash, 'hex'), Buffer.from(derivedHash, 'hex'));
  }

  /**
   * Create a new user and store it in the in‑memory collection.
   * @param {{name:string,email:string,password:string}} param0
   * @returns {User}
   */
  static async create({ name, email, password }) {
    // Basic validation
    if (!name || !email || !password) {
      throw new Error('Name, email and password are required');
    }
    const existing = await this.findByEmail(email);
    if (existing) {
      throw new Error('User with this email already exists');
    }
    const id = uuidv4();
    const passwordHash = this.hashPassword(password);
    const user = new User({ id, name, email, passwordHash });
    this._store.set(id, user);
    return user;
  }

  /**
   * Find a user by its e‑mail address.
   * @param {string} email
   * @returns {Promise<User|null>}
   */
  static async findByEmail(email) {
    for (const user of this._store.values()) {
      if (user.email === email) return user;
    }
    return null;
  }

  /**
   * Find a user by its identifier.
   * @param {string} id
   * @returns {Promise<User|null>}
   */
  static async findById(id) {
    return this._store.get(id) || null;
  }

  /**
   * Validate a password against the stored hash.
   * @param {string} plainPassword
   * @returns {boolean}
   */
  async validatePassword(plainPassword) {
    return User.verifyPassword(plainPassword, this.passwordHash);
  }

  /**
   * Convert user instance to a plain object suitable for responses (without password).
   */
  toJSON() {
    const { passwordHash, ...rest } = this;
    return { ...rest };
  }
}

// In‑memory storage (Map keyed by user id)
User._store = new Map();

export default User;
