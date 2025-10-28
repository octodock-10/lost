import { Model, DataTypes } from 'sequelize';
import db from '../database.js';
import User from './User.js';
import Notification from './Notification.js';

class LostItem extends Model {}

LostItem.init(
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    title: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    location: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    dateLost: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
    isFound: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
    },
    userId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'Users',
        key: 'id',
      },
    },
  },
  {
    sequelize: db,
    modelName: 'LostItem',
    tableName: 'lost_items',
    timestamps: true,
  }
);

// Associations
LostItem.belongsTo(User, { foreignKey: 'userId', as: 'owner' });
User.hasMany(LostItem, { foreignKey: 'userId', as: 'lostItems' });

LostItem.hasMany(Notification, { foreignKey: 'lostItemId', as: 'notifications' });
Notification.belongsTo(LostItem, { foreignKey: 'lostItemId', as: 'lostItem' });

export default LostItem;
